import re

from app.schemas import Filters
from llm.prompts import SEARCH
from llm.providers.client import generate


def pick(text, groups):
    for key, pattern in groups.items():
        if re.search(pattern, text):
            return key


ALIASES = {
    "black": "қара",
    "white": "ақ",
    "blue": "көк",
    "grey": "сұр",
    "gray": "сұр",
    "green": "жасыл",
    "purple": "күлгін",
    "brown": "қоңыр",
    "pink": "қызғылт",
    "shoes": "обувь",
    "clothing": "киім",
    "clothes": "киім",
    "outerwear": "сырт киім",
    "jacket": "күртеше",
    "jackets": "күртеше",
    "bags": "сөмке",
    "bag": "сөмке",
    "sports": "спорттық киім",
    "tablets": "планшет",
    "tablet": "планшет",
    "phones": "телефон",
    "size": "өлшем",
    "tvs": "телевизор",
    "marketplaces": "маркетплейс",
    "marketplace": "маркетплейс",
    "almatyda": "алматыда",
    "almatyden": "алматыдан",
    "almatydan": "алматыдан",
    "astanada": "астанада",
    "astanadan": "астанадан",
    "shymkentte": "шымкентте",
    "karagandy": "қарағанды",
    "kerek": "керек",
    "arzan": "арзан",
    "myn": "мың",
    "mynnan": "мыңнан",
    "ming": "мың",
    "deyin": "дейін",
    "dein": "дейін",
    "kara": "қара",
    "qara": "қара",
    "kok": "көк",
    "aq": "ақ",
    "ak": "ақ",
    "hudi": "худи",
    "krossovki": "кроссовки",
    "kiim": "киім",
    "ayaq": "аяқ",
    "ayak": "аяқ",
    "sumka": "сөмке",
    "kurtka": "күртеше",
    "telefon": "телефон",
    "noutbuk": "ноутбук",
    "aifon": "iphone",
    "айфoн": "iphone",
    "naushnik": "наушник",
    "kulakkap": "құлаққап",
    "sagat": "сағат",
    "olshem": "өлшем",
    "razmer": "размер",
    "salystyr": "салыстыр",
    "tenge": "теңге",
    "арзанырақ": "арзан",
}


def normalize(query):
    q = re.sub(
        r"\w+", lambda m: ALIASES.get(m[0], m[0]), query.casefold().replace("ё", "е")
    )
    q = re.sub(r"\b(iphone|galaxy|айфон|redmi)(?=\d|s\d)", r"\1 ", q)
    return re.sub(r"(?<=\d)\s*(?:к|k|мың|myn|тыс)\b", " мың", q)


def offline(query):
    q = normalize(query)
    city = pick(
        q,
        {
            "Almaty": "алмат|almaty",
            "Aktobe": "ақтөбе|актюбинск|актобе|aktobe",
            "Atyrau": "атырау|atyrau",
            "Aktau": "ақтау|актау|aktau",
            "Pavlodar": "павлодар|pavlodar",
            "Taraz": "тараз|taraz",
            "Semey": "семей|семее|semey",
            "Oskemen": "өскемен|усть-каменогорск|oskemen",
            "Kostanay": "қостанай|костанай|костанае|kostanay",
            "Kyzylorda": "қызылорда|кызылорд|kyzylorda",
            "Oral": r"\bорал|уральск|\boral\b",
            "Kokshetau": "көкшетау|кокшетау|kokshetau",
            "Petropavl": "петропавл|қызылжар|petropavl",
            "Turkistan": "түркістан|туркестан|turkistan",
            "Taldykorgan": "талдықорған|талдыкорган|taldykorgan",
            "Zhezkazgan": "жезқазған|жезказган|zhezkazgan",
            "Konaev": "қонаев|конаев|konaev",
            "Astana": "астан|astana",
            "Shymkent": "шымкент|shymkent",
            "Karaganda": "қарағанды|караганд|karaganda",
        },
    )
    brand = pick(
        q,
        {
            "Apple": "айфон|iphone|apple|эппл|macbook|макбук|airpods|ipad",
            "Samsung": "самсунг|samsung|galaxy",
            "Xiaomi": "xiaomi|сяоми|redmi|редми",
            "Sony": "sony|сони",
            "Lenovo": "lenovo|леново",
            "Asus": "asus|асус",
            "JBL": "jbl",
            "Huawei": "huawei|хуавей",
        },
    )
    for title in [
        "HP",
        "Acer",
        "Honor",
        "Google",
        "Dell",
        "Bose",
        "Marshall",
        "Sennheiser",
        "Anker",
        "LG",
        "TCL",
        "Garmin",
        "Amazfit",
        "Canon",
        "Nikon",
        "Fujifilm",
        "OnePlus",
        "Hisense",
        "Zara",
        "Bershka",
        "Pull&Bear",
        "Mango",
        "Stradivarius",
        "Massimo Dutti",
        "Oysho",
        "H&M",
        "LC Waikiki",
        "DeFacto",
        "Koton",
        "Reserved",
        "House",
        "Levi’s",
        "Nike",
        "adidas",
        "Puma",
        "New Balance",
        "Skechers",
        "Converse",
        "Reebok",
        "Under Armour",
        "Columbia",
        "The North Face",
        "Calvin Klein",
        "Tommy Hilfiger",
        "Lacoste",
        "Geox",
        "Jack & Jones",
        "Спортмастер",
        "Trendyol",
        "ASOS",
        "SHEIN",
        "Next",
        "Farfetch",
    ]:
        if re.search(
            r"(?<![a-z])"
            + re.escape(title.lower()).replace(r"\&", r"\s*(?:&|and)?\s*")
            + r"(?![a-z])",
            q,
        ):
            brand = title
            break
    brand = (
        pick(
            q,
            {
                "Zara": r"\bзара\b",
                "Bershka": "бершк",
                "Pull&Bear": "пулл? энд бир",
                "Nike": "найк",
                "adidas": "адидас",
                "Puma": "пума",
                "New Balance": "нью баланс",
            },
        )
        or brand
    )
    size_match = re.search(
        r"(?<![a-zа-я0-9])(xxl|xl|xs|s|m|l)(?![a-zа-я0-9])|(?:өлшем[і]?|размер[а]?)\s*(3[6-9]|4[0-5])\b|\b(3[6-9]|4[0-5])\s*(?:өлшем|размер)",
        q,
    )
    size = (
        next((v.upper() for v in size_match.groups() if v), None)
        if size_match
        else None
    )
    color = pick(
        q,
        {
            "Қара": r"\bқара\b|черн[а-я]+",
            "Көк": r"\bкөк\b|син(?:ие|яя|ий|его|юю)",
            "Ақ": r"\bақ\b|бел(?:ая|ый|ые|ую)",
            "Беж": "беж",
            "Қызғылт": "қызғылт|розов",
            "Жасыл": "жасыл|зелен",
            "Сұр": r"\bсұр\b|сер(?:ые|ая|ый)",
            "Күлгін": "күлгін|фиолетов",
            "Қоңыр": "қоңыр|коричнев",
        },
    )
    garment = pick(
        q,
        {
            "кроссовкалар": "кроссов|крассов|sneaker",
            "кеды": "кеды",
            "худи": "худи|hoodie",
            "джинсы": "джинс|jeans",
            "футболка": "футболк|t-shirt",
            "көйлек": "көйлек|плать",
            "жейде": "жейде|рубаш",
            "свитшот": "свитшот",
            "жемпір": "жемпір|свитер",
            "рюкзак": "рюкзак|backpack",
            "сөмке": "сөмке|сумк",
            "пальто": "пальто",
            "бомбер": "бомбер",
            "шалбар": "шалбар|брюк",
        },
    )
    category = pick(
        q,
        {
            "shoes": "аяқ киім|обувь|кроссов|кеды|sneaker",
            "sport": "спорттық киім|спортивн|спорт шалбар|^спорт$",
            "outerwear": "күртеше|куртк|пальто|бомбер|сырт киім",
            "bags": "сөмке|сумк|рюкзак|backpack",
            "clothing": r"\bкиім|одежд|көйлек|плать|джинс|жейде|рубаш|худи|жемпір|hoodie|jeans|свитер",
            "headphones": "құлаққап|наушник|airpods|headphones",
            "laptop": "ноутбу[кг]|макбук|macbook|laptop",
            "tablet": "планшет|ipad|galaxy tab",
            "speaker": "колонк|динамик|speaker",
            "camera": "фотоаппарат|камер|camera",
            "tv": r"теледидар|телевизор|\btv\b",
            "watch": "сағат|часы|watch",
            "smartphone": "смартфон|телефон|айфон|iphone|galaxy|редми|redmi|smartphone",
        },
    )
    if category == "shoes" and not size:
        shoe = re.search(r"\b(3[6-9]|4[0-5])\b(?!\s*(?:мың|тыс|000|тг|₸))", q)
        if shoe:
            size = shoe[1]
    kind = pick(
        q,
        {
            "private": "жеке|частн",
            "business": "дүкен|магазин|бизнес",
            "external": "маркетплейс|басқа платформа|других платформ",
        },
    )
    q = (
        q.replace("айфон", "iphone")
        .replace("макбук", "macbook")
        .replace("редми", "redmi")
    )
    model = re.search(
        r"\b(?:iphone|galaxy|redmi|macbook|airpods|ipad|thinkpad|zenbook)(?:\s+(?:[as]?\d{1,2}[a-z]?|pro|max|ultra|air|note|m\d|plus)\b){0,4}",
        q,
    )
    # Keep model numbers out of grouped prices ("iPhone 15 300 000").
    if model:
        q = q[: model.start()] + " " + q[model.end() :]
    lo = hi = None
    for m in re.finditer(
        r"(?<!\w)(\d{1,3}(?:[ ,.]\d{3})+|\d{3,10}|\d{1,2}(?=\s*(?:мың|тыс|k\b)))\s*(мың|тыс\.?|k\b)?",
        q,
    ):
        if re.match(r"(гб|gb|tb|тб)", q[m.end() :]):
            continue
        n = int(re.sub(r"\D", "", m[1])) * (1000 if m[2] else 1)
        if re.search(r"(?:от|above|from|дороже)\s*$", q[: m.start()]) or re.match(
            r"(?:теңге|тг)?-?(?:дан|ден|тан|тен|нан|нен)\s*(?:жоғары|бастап|қымбат)",
            q[m.end() :],
        ):
            lo = n
        else:
            hi = n
    name = model[0] if model else garment
    if not (category or brand or name or size or city or color or kind or lo or hi):
        name = re.sub(
            r"\b(найди|мне|покажи|тауып|бер|керек|ізде|сравни|бағасы|цена)\b", "", q
        ).strip()
        name = re.split(r"\s+(?:до|от|за|в|\d)", name)[0].strip(" ?") or None
    return Filters(
        size=size,
        color=color,
        category=category,
        brand=brand,
        model=name,
        min_price=lo,
        max_price=hi,
        currency="KZT",
        location=city,
        seller_type=kind,
    )


def understand(query):
    return generate(SEARCH, query, Filters) or offline(query)
