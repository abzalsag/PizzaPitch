import httpx
from app.core.settings import GO_URL
from app.schemas import Filters


class Catalog:
    def __init__(self):
        self.ids = set()
        self.actions = {
            "search_products": self.search_products,
            "compare_products": self.compare_products,
            "get_product_details": self.get_product_details,
            "get_available_offers": self.get_available_offers,
            "get_price_history": self.get_price_history,
        }
        self.definitions = []
        for name in self.actions:
            schema = {
                "type": "object",
                "properties": {"id": {"type": "integer"}},
                "required": ["id"],
                "additionalProperties": False,
            }
            if name == "search_products":
                schema = Filters.model_json_schema()
            if name == "compare_products":
                schema = {
                    "type": "object",
                    "properties": {
                        "ids": {"type": "array", "items": {"type": "integer"}}
                    },
                    "required": ["ids"],
                    "additionalProperties": False,
                }
            self.definitions.append(
                {"type": "function", "function": {"name": name, "parameters": schema}}
            )

    def call(self, name, args):
        if name not in self.actions:
            raise ValueError("unknown tool")
        return self.actions[name](**args)

    def get(self, path, params=None):
        return (
            httpx.get(GO_URL + "/products" + path, params=params, timeout=3)
            .raise_for_status()
            .json()
        )

    def search_products(self, **args):
        params = Filters(**args).model_dump(exclude_none=True, exclude={"currency"})
        params["q"] = params.pop("model", "")
        items = self.get("", params)[:10]
        self.ids.update(p["id"] for p in items)
        return items

    def path(self, id):
        if type(id) != int or id < 1:
            raise ValueError("invalid id")
        return "/" + str(id)

    def get_product_details(self, id):
        p = self.get(self.path(id))
        self.ids.add(id)
        return p

    def get_available_offers(self, id):
        return self.get(self.path(id) + "/offers")[:10]

    def get_price_history(self, id):
        return self.get(self.path(id) + "/history")[:20]

    def compare_products(self, ids):
        return [
            {
                "product": self.get_product_details(i),
                "offers": self.get_available_offers(i),
            }
            for i in ids[:4]
        ]
