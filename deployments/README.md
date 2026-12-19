# Жергілікті іске қосу

Docker Compose конфигурациясы [жоба түбінде](../compose.yaml). PostgreSQL және Redis порттары ішкі желіде. API порттары тек localhost адресінде ашылады. Демо дерексіз іске қосу үшін .env файлына POSTGRES_PASSWORD және JWT_SECRET мәндерін бөлек `openssl rand -hex 32` арқылы жасап жазыңыз. Содан кейін `docker compose up --build -d` орындаңыз.

## Docker қолданбай іске қосу

PostgreSQL 16 бос базасының қосылу адресін DATABASE_URL айнымалысына орнатыңыз. Қосымша Redis үшін REDIS_ADDR=127.0.0.1:6379 мәнін экспорттаңыз. Go 1.26.4, Python 3.11, psql және golang-migrate қажет.

```sh
export JWT_SECRET=$(openssl rand -hex 32)
migrate -path backend/db/migrations -database "$DATABASE_URL" up
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/demo.sql
python3.11 -m venv .venv
.venv/bin/pip install -r services/ai-service/requirements-dev.txt
.venv/bin/uvicorn app.main:app --app-dir services/ai-service --port 8000 &
(cd backend && go run ./cmd/api)
```

GO_URL әдепкіде http://127.0.0.1:8080, AI_URL әдепкіде http://127.0.0.1:8000. Жергілікті іске қосқанда .env автоматты оқылмайды. Серверді тек өз компьютеріңізде тыңдату үшін ADDR=127.0.0.1:8080 орнатыңыз.
