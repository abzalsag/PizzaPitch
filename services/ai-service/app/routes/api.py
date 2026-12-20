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
