from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Schema(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class Query(Schema):
    query: str = Field(min_length=1, max_length=500)


class Filters(Schema):
    size: str | None
    color: str | None
    category: str | None
    brand: str | None
    model: str | None
    min_price: int | None = Field(ge=1, le=10000000000)
    max_price: int | None = Field(ge=1, le=10000000000)
    currency: Literal["KZT"]
    location: str | None
    seller_type: Literal["business", "private", "external"] | None

    @model_validator(mode="after")
    def bounds(self):
        if self.min_price and self.max_price and self.min_price > self.max_price:
            raise ValueError("inverted range")
        return self


class Product(Schema):
    id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=180)
    brand: str = Field(default="", max_length=80)


class MatchRequest(Schema):
    product: Product
    candidates: list[Product] = Field(min_length=1, max_length=50)


class Score(Schema):
    id: int
    score: float = Field(ge=0, le=1)


class Matches(Schema):
    matches: list[Score]


class Answer(Schema):
    answer: str
    product_ids: list[int]


class ChatQuery(Query):
    history: list[str] = Field(default_factory=list, max_length=4)
    location: str | None = Field(default=None, max_length=50)

    @model_validator(mode="after")
    def valid_history(self):
        if any(not 1 <= len(q) <= 500 for q in self.history):
            raise ValueError("invalid history")
        return self
