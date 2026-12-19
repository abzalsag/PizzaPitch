import re
from llm.tools import Catalog
from llm.chains.search import offline
from llm.providers.client import generate
from llm.prompts import CHAT
from app.schemas import Answer


def chat(query):
    catalog = Catalog()
    reply = generate(CHAT, query, Answer, catalog)
    if reply and catalog.ids and set(reply.product_ids) <= catalog.ids:
        return reply
    kk = re.search("[әіңғүұқөһ]|керек|тауып|салыстыр|арзан", query.lower())
    filters = offline(query)
    items = catalog.search_products(**filters.model_dump())[:3]
    if not items:
        return Answer(
            answer="Тауар табылмады." if kk else "Товаров не найдено.", product_ids=[]
        )
    lines = [
        "Ең арзан ұсыныс тізімнің басында."
        if kk
        else "Сначала самое дешёвое предложение."
    ]
    for p in items:
        lines.append(f"{p['name']} — {p['price']} ₸")
    if len(items) == 1:
        for o in catalog.get_available_offers(items[0]["id"]):
            if (
                filters.min_price
                and o["price"] < filters.min_price
                or filters.max_price
                and o["price"] > filters.max_price
                or filters.location
                and o["location"].casefold() != filters.location.casefold()
                or filters.seller_type
                and o["seller_type"] != filters.seller_type
            ):
                continue
            lines.append(f"{o['seller']} ({o['location']}) — {o['price']} ₸")
    return Answer(answer="\n".join(lines), product_ids=[p["id"] for p in items])
