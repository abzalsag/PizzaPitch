from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core import settings
from app.main import app
from llm.chains.search import offline
from llm.tools import Catalog

client = TestClient(app)


@pytest.fixture(autouse=True)
def local(monkeypatch):
    monkeypatch.setattr(settings, "KEY", "")


@pytest.mark.parametrize(
    "line", Path(__file__).with_name("queries.tsv").read_text().splitlines()
)
def test_quality(line):
    q, expected = line.split("\t")
    result = client.post("/api/v1/search/understand", json={"query": q}).json()
    for pair in expected.split():
        k, v = pair.split("=")
        assert str(result[k]) == v.replace("_", " ")


def test_validation():
    assert client.get("/health").json()["ok"]
    for q in [" ", "от 500000 до 100000"]:
        assert (
            client.post("/api/v1/search/understand", json={"query": q}).status_code
            == 422
        )


def test_rank():
    r = client.post(
        "/api/v1/products/match",
        json={
            "product": {"id": 1, "name": "iPhone 15 Pro"},
            "candidates": [
                {"id": 2, "name": "Galaxy S24"},
                {"id": 3, "name": "Pro Айфон 15"},
            ],
        },
    )
    assert r.json()["matches"][0] == {"id": 3, "score": 1}


def test_assistant(monkeypatch):
    monkeypatch.setattr(
        Catalog,
        "get",
        lambda self, path, params=None: (
            [{"id": 1, "name": "iPhone", "price": 500}] if not path else []
        ),
    )
    assert client.post("/api/v1/assistant/chat", json={"query": "айфон керек"}).json()[
        "product_ids"
    ] == [1]


def test_provider(monkeypatch):
    import httpx

    monkeypatch.setattr(settings, "KEY", "fake")

    def post(self, url, json):
        assert json["response_format"]["json_schema"]["strict"]
        if len(json["messages"]) == 2:
            msg = {
                "role": "assistant",
                "tool_calls": [
                    {
                        "id": "a",
                        "function": {
                            "name": "search_products",
                            "arguments": offline("iphone").model_dump_json(),
                        },
                    }
                ],
            }
        else:
            assert json["messages"][-1]["role"] == "tool"
            msg = {"content": '{"answer":"iPhone","product_ids":[4]}'}
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": msg}]},
        )

    monkeypatch.setattr(httpx.Client, "post", post)
    monkeypatch.setattr(Catalog, "get", lambda *args: [{"id": 4}])
    from llm.agents.shop import chat

    assert chat("iphone").product_ids == [4]


def test_chat_refine(monkeypatch):
    calls = []

    def get(self, path, params=None):
        calls.append(params)
        if path:
            return [
                {"seller": "Shop", "price": 12000, "location": "Astana"},
                {"seller": "Wrong", "price": 16000, "location": "Almaty"},
            ]
        return [{"id": 7, "name": "худи", "price": 12000}]

    monkeypatch.setattr(Catalog, "get", get)
    result = client.post(
        "/api/v1/assistant/chat",
        json={
            "history": ["almatyda Zara hudi kerek", "M", "Ал Астанада ше?"],
            "query": "Ең арзанын көрсет",
        },
    ).json()
    assert calls[0]["location"] == "Astana" and calls[0]["brand"] == "Zara"
    assert calls[0]["size"] == "M" and calls[0]["q"] == "худи"
    assert "Wrong" not in result["answer"] and "Shop" in result["answer"]


def test_chat_compare(monkeypatch):
    def get(self, path, params=None):
        if params["q"] == "iphone 15":
            return [{"id": 11, "name": "iPhone 15", "price": 279000}]
        assert params["q"] == "galaxy s24"
        return [{"id": 12, "name": "Galaxy S24", "price": 260000}]

    monkeypatch.setattr(Catalog, "get", get)
    result = client.post(
        "/api/v1/assistant/chat", json={"query": "iPhone 15 пен Galaxy S24 салыстыр"}
    ).json()
    assert result["product_ids"] == [11, 12]
    assert "19 000 ₸" in result["answer"]


def test_chat_history_limit():
    assert (
        client.post(
            "/api/v1/assistant/chat", json={"query": "M", "history": ["a"] * 5}
        ).status_code
        == 422
    )


@pytest.mark.parametrize(
    "locale, prefix", [("kk", "Сәйкес"), ("ru", "Нет"), ("en", "No matches")]
)
def test_language_preference(monkeypatch, locale, prefix):
    monkeypatch.setattr(Catalog, "get", lambda *args, **kwargs: [])
    result = client.post(
        "/api/v1/assistant/chat",
        headers={"Accept-Language": locale},
        json={"query": "Samsung"},
    )
    assert result.json()["answer"].startswith(prefix)


def test_english_filters():
    f = offline("black shoes size 42 in Almaty under 50k")
    assert (f.category, f.color, f.size, f.location, f.max_price) == (
        "shoes",
        "Қара",
        "42",
        "Almaty",
        50000,
    )
