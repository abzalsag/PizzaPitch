import httpx
from pydantic import ValidationError
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from app.routes.api import router
from app.core.settings import KEY

app = FastAPI(title="PizzaPitch AI", version="1.0")
app.include_router(router)


@app.exception_handler(httpx.HTTPError)
def unavailable(request, exc):
    return JSONResponse(status_code=503, content={"error": "catalog unavailable"})


@app.exception_handler(ValidationError)
def invalid(request, exc):
    return JSONResponse(status_code=422, content={"error": "invalid filters"})


@app.get("/health")
def health():
    return {"ok": True, "provider_configured": bool(KEY)}
