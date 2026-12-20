"""Run only against an isolated, migrated database with demo.sql loaded."""

import concurrent.futures
import json
import os
import uuid

import httpx
from websockets.sync.client import connect

base = os.getenv("API", "http://127.0.0.1:18089")
client = httpx.Client(base_url=base + "/api/v1/", timeout=40)


def call(method, path, token="", data=None, status=200):
    headers = {"Authorization": "Bearer " + token} if token else {}
    r = client.request(method, path, headers=headers, json=data)
    assert r.status_code == status, (path, r.status_code, r.text)
    return r.json()


def register():
    credentials = {
        "email": uuid.uuid4().hex + "@example.test",
        "password": uuid.uuid4().hex,
    }
    call("POST", "auth/register", data=credentials)
    return call("POST", "auth/login", data=credentials)["token"]


assert client.get(base + "/health").is_success
query = {"query": "Алматыда 300 мыңға дейін айфон керек"}
items = call("POST", "search", data=query)
assert any(i["name"] == "iPhone 15" and i["price"] == 279000 for i in items)
assert len(call("GET", "stores")) >= 22
products = call("GET", "products")
assert len(products) >= 140
photos = [p for p in products if p["photo"]]
assert len(photos) >= 289
assert sum(b["total"] for b in call("GET", "brands?photos=true")) == len(photos)
call("GET", "brands?photos=invalid", status=400)
assert items[0]["id"] in call("POST", "assistant/chat", data=query)["product_ids"]
assert (
    call(
        "POST",
        "products/match",
        data={
            "product": {"id": 1, "name": "iPhone"},
            "candidates": [{"id": 2, "name": "айфон"}],
        },
    )["matches"][0]["score"]
    == 1
)
seller, buyer, other = register(), register(), register()
call("POST", "products", buyer, {}, 403)
for t in [seller, other]:
    call("POST", "sellers", t, {"name": "Test", "kind": "private"})
name = uuid.uuid4().hex
p = call(
    "POST",
    "products",
    seller,
    {
        "name": name,
        "category_id": 1,
        "brand": "Test",
        "specs": {
            "_photo": "ss.jpg",
            "_origin": "https://example.test",
            "color": "green",
        },
    },
)["id"]
assert call("GET", f"products/{p}")["specs"] == {"color": "green"}
l = call(
    "POST",
    "listings",
    seller,
    {"product_id": p, "stock": 1, "price": 500, "location": "Almaty"},
)["id"]
call("PUT", f"favorites/{p}", buyer)
assert call("GET", "favorites", buyer)[0]["id"] == p
call("PATCH", f"listings/{l}", other, {"price": 1}, 404)
path = "products?q=" + name
assert call("GET", path)[0]["price"] == 500
with connect(
    base.replace("http", "ws", 1) + "/ws", origin="http://localhost:5173"
) as ws:
    ws.send(buyer)
    assert json.loads(ws.recv(timeout=3))["type"] == "ready"
    call("PATCH", f"listings/{l}", seller, {"price": 400})
    assert json.loads(ws.recv(timeout=3))["price"] == 400
    assert call("GET", path)[0]["price"] == 400
    assert len(call("GET", f"products/{p}/history")) == 2
    with concurrent.futures.ThreadPoolExecutor(2) as pool:

        def buy(_):
            return client.post(
                "orders",
                headers={"Authorization": "Bearer " + buyer},
                json={"listing_id": l, "quantity": 1},
            )

        results = list(pool.map(buy, range(2)))
    assert sorted(r.status_code for r in results) == [200, 404]
    o = call("GET", "orders", buyer)[0]["id"]
    assert not call("GET", path)
    call("PATCH", f"orders/{o}", other, {"status": "cancelled"}, 404)
    call("PATCH", f"orders/{o}", seller, {"status": "cancelled"})
    assert json.loads(ws.recv(timeout=3))["status"] == "cancelled"
    assert call("GET", path)
profile = {
    "display_name": "Tester",
    "city": "Almaty",
    "alerts": False,
    "local_first": True,
}
call("PUT", "profile", buyer, profile)
assert call("GET", "me", buyer)["city"] == "Almaty"
call("PUT", f"products/{p}/reviews", buyer, {"body": "Сапасы жақсы", "rating": 5})
assert call("GET", f"products/{p}/reviews")[0]["author"] == "Tester"
assert "application/ld+json" in client.get(base + f"/p/{p}").text
assert f"/p/{p}</loc>" in client.get(base + "/sitemap.xml").text
payment = {
    "listing_id": l,
    "quantity": 1,
    "price": 399,
    "request_id": str(uuid.uuid4()),
    "method": "card",
    "delivery": "pickup",
}
call("POST", "checkout", buyer, payment, 409)
payment["price"] = 400
receipt = call("POST", "checkout", buyer, payment)
assert (
    receipt["amount"] == 400
    and call("POST", "checkout", buyer, payment)["id"] == receipt["id"]
)
assert call("GET", "payments", other) == []
offer = call("GET", f"products/{items[0]['id']}/offers")[0]
qr = {
    "external_id": offer["external_id"],
    "price": offer["price"],
    "quantity": 2,
    "request_id": str(uuid.uuid4()),
    "method": "qr",
    "delivery": "courier",
}
assert call("POST", "checkout", buyer, qr)["amount"] == 2 * offer["price"]
assert len(call("GET", "payments", buyer)) == 2
shops = call("GET", "stores")
assert len(shops) >= 57
zara = next(s for s in shops if s["name"] == "Zara")
assert set(zara["cities"]) == {"Almaty", "Astana"}
match = call(
    "POST",
    "search?source=" + zara["code"],
    data={"query": "Алматыда Zara худи M керек"},
)
assert match and all(
    i["brand"] == "Zara" and "худи" in i["name"] and i["cities"] == ["Almaty"]
    for i in match
)
garment = call("GET", f"products/{match[0]['id']}/offers")[0]
payment = {
    "external_id": garment["external_id"],
    "price": garment["price"],
    "quantity": 1,
    "request_id": str(uuid.uuid4()),
    "method": "card",
    "delivery": "pickup",
    "size": "99",
}
call("POST", "checkout", buyer, payment, 400)
payment["size"] = "M"
assert call("POST", "checkout", buyer, payment)["size"] == "M"
call("POST", "auth/logout", buyer)
call("GET", "me", buyer, status=401)
print("Integration checks passed")
