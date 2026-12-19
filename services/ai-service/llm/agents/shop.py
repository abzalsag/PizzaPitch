import re

from app.schemas import Answer
from llm.chains.search import normalize, offline
from llm.prompts import CHAT
from llm.providers.client import generate
from llm.tools import Catalog

COMPARE = r"сравн|салыстыр|compare|\bvs\b"
CHEAP = r"арзан|дешев|cheapest"


def resolve(query, history, location):
    """Inherit constraints only for refinements, never for a new model."""
    f = offline(query)
    if (
        history
        and not f.category
        and not f.brand
        and (not f.model or re.search(CHEAP, query))
    ):
        prior = resolve(normalize(history[-1]), history[:-1], location)
        changes = f.model_dump(exclude_none=True, exclude={"model"})
        if f.max_price and prior.min_price and prior.min_price > f.max_price:
            changes["min_price"] = None
        if f.min_price and prior.max_price and prior.max_price < f.min_price:
            changes["max_price"] = None
        f = prior.model_copy(update=changes)
    if not f.location:
        f.location = location
    return f


def matches(o, f):
    return (
        (not f.min_price or o["price"] >= f.min_price)
        and (not f.max_price or o["price"] <= f.max_price)
        and (not f.location or o["location"].casefold() == f.location.casefold())
        and (not f.seller_type or o["seller_type"] == f.seller_type)
    )


def price(n):
    return f"{n:,} ₸".replace(",", " ")


def chat(query, history=None, location=None, language=None):
    history = history or []
    catalog = Catalog()
    languages = {"kk": "Kazakh", "ru": "Russian", "en": "English"}
    prompt = CHAT
    if language in languages:
        prompt += (
            " Use the selected interface language for the reply: " + languages[language]
        )
    reply = generate(
        prompt,
        {"query": query, "history": history, "location": location},
        Answer,
        catalog,
    )
    if (
        reply
        and reply.answer.strip()
        and reply.product_ids
        and set(reply.product_ids) <= catalog.ids
    ):
        return reply
    q = normalize(query)
    kk = re.search("[әіңғүұқөһ]|керек|тауып|салыстыр|арзан|алматыда|астанада", q)
    if language not in languages:
        language = "kk" if kk else "ru" if re.search("[а-я]", q) else "en"
    gap_label = {
        "kk": "Баға айырмасы",
        "ru": "Разница в цене",
        "en": "Price difference",
    }[language]
    # Retain the pair when the user refines a comparison by city or price.
    topic = q
    for past in reversed(history):
        current = offline(topic)
        if (
            current.brand
            or current.category
            or (current.model and not re.search(CHEAP, topic))
        ):
            break
        topic = normalize(past)
    comparison = bool(re.search(COMPARE, topic))
    parts = (
        re.split(
            r"\s+(?:пен|мен|бен|и|vs\.?|және|или|and)\s+|\s*,\s+(?=[a-zа-я])",
            topic,
            maxsplit=1,
        )
        if comparison
        else [q]
    )
    f = resolve(q, history, location)
    groups = []
    for part in parts:
        item_filter = f
        if len(parts) == 2:
            item_filter = offline(part)
            for key in (
                "location",
                "min_price",
                "max_price",
                "seller_type",
                "size",
                "color",
            ):
                setattr(item_filter, key, getattr(f, key))
            if not item_filter.category and not item_filter.model:
                item_filter.category = f.category
        found = catalog.search_products(**item_filter.model_dump())
        if item_filter.model:
            found.sort(
                key=lambda p: p["name"].casefold() != item_filter.model.casefold()
            )
        groups.append(found)
    if not all(groups):
        return Answer(
            answer={
                "kk": "Сәйкес тауар табылмады. Қаланы немесе баға шегін өзгертіп көріңіз.",
                "ru": "Нет совпадений. Попробуйте изменить город или бюджет.",
                "en": "No matches. Try a different city or budget.",
            }[language],
            product_ids=[],
        )
    items = (
        [g[0] for g in groups]
        if len(groups) > 1
        else groups[0][: 1 if comparison or re.search(CHEAP, q) else 3]
    )
    lines = []
    for p in items:
        name = p["name"]
        if p.get("brand") and not name.casefold().startswith(p["brand"].casefold()):
            name = p["brand"] + " " + name
        lines.append(
            f"{name} — {price(p['price'])}"
            + (" · " + p["seller"] if p.get("seller") else "")
        )
    if len(items) == 2 and comparison:
        gap = abs(items[0]["price"] - items[1]["price"])
        lines.append(gap_label + " — " + price(gap))
    if len(items) == 1:
        offers = [
            o for o in catalog.get_available_offers(items[0]["id"]) if matches(o, f)
        ]
        for o in offers[:5]:
            lines.append(f"{o['seller']} ({o['location']}) — {price(o['price'])}")
        if len(offers) > 1:
            lines.append(
                gap_label + " — " + price(offers[-1]["price"] - offers[0]["price"])
            )
    return Answer(answer="\n".join(lines), product_ids=[p["id"] for p in items])
