from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core import settings
from llm.tools import Catalog
from llm.chains.search import offline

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
