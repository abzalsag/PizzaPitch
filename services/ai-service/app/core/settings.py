import os

GO_URL = os.getenv("GO_URL", "http://127.0.0.1:8080").rstrip("/") + "/api/v1"
LLM_URL = os.getenv("LLM_URL", "https://api.openai.com/v1").rstrip("/")
KEY = os.getenv("OPENAI_API_KEY", "")
MODEL = os.getenv("LLM_MODEL", "gpt-4.1-mini")
