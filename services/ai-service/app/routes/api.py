from fastapi import APIRouter, Header

from app.schemas import Answer, ChatQuery, Filters, Matches, MatchRequest, Query
from app.services.matching import match
from llm.agents.shop import chat
from llm.chains.search import understand

router = APIRouter(prefix="/api/v1")


@router.post("/search/understand")
def parse(body: Query) -> Filters:
    return understand(body.query)


@router.post("/products/match")
def rank(body: MatchRequest) -> Matches:
    return match(body)


@router.post("/assistant/chat")
def assistant(body: ChatQuery, accept_language: str = Header(default="")) -> Answer:
    lang = accept_language.lower().split(",")[0].split("-")[0]
    return chat(body.query, body.history, body.location, lang)
