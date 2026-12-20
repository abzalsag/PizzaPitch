import re
from difflib import SequenceMatcher

from app.schemas import Matches, Score
from llm.prompts import MATCH
from llm.providers.client import generate


def tokens(product):
    s = (
        (product.brand + " " + product.name)
        .lower()
        .replace("айфон", "iphone")
        .replace("гб", "gb")
        .replace("самсунг", "samsung")
    )
    return sorted(set(re.findall(r"[a-zа-я]+|\d+", s)))


def match(req):
    result = generate(MATCH, req.model_dump(), Matches)
    allowed = {p.id for p in req.candidates}
    if (
        not result
        or {x.id for x in result.matches} != allowed
        or len(result.matches) != len(allowed)
    ):
        target = tokens(req.product)
        result = Matches(
            matches=[
                Score(
                    id=p.id,
                    score=round(SequenceMatcher(None, target, tokens(p)).ratio(), 3),
                )
                for p in req.candidates
            ]
        )
    result.matches.sort(key=lambda item: -item.score)
    return result
