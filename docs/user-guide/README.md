# API арқылы көрсету

Жоба түбінде `sh scripts/setup.sh` орындаңыз. Демоға таза база және кілтсіз режим қолайлы.

```sh
api=http://localhost:18089/api/v1
curl -s "$api/search" -H 'Content-Type: application/json' -d '{"query":"Алматыда 300 мыңға дейін айфон керек"}'
curl -s "$api/assistant/chat" -H 'Content-Type: application/json' -d '{"query":"Найди iPhone до 300000 в Алматы"}'
```

Демода iPhone 15 үшін бес ұсыныс бар. Ең төменгі баға 279 000 ₸. Іздеу қайтарған id санын төмендегі 1 орнына қойыңыз. Бұл listing мысалына да қатысты.

```sh
curl -s "$api/products/1/offers"
curl -s "$api/products/1/history"
```

## Сатушы ретінде ұсыныс жариялау

Төмендегі мысалға curl, openssl және jq қажет. Ол жаңа демо аккаунт ашады.

```sh
credentials=$(jq -n --arg email "$(openssl rand -hex 6)@example.test" --arg password "$(openssl rand -hex 16)" '{email:$email,password:$password}')
token=$(curl -fsS "$api/auth/register" -H 'Content-Type: application/json' -d "$credentials" | jq -er .token)
auth="Authorization: Bearer $token"
curl -fsS "$api/sellers" -H "$auth" -d '{"name":"Dala","kind":"business"}'
curl -fsS "$api/listings" -H "$auth" -d '{"product_id":1,"price":275000,"stock":3,"location":"Almaty"}'
curl -fsS "$api/products/1/offers"
```

Ұсыныстағы listing_id бойынша жаңа аккаунттан POST /orders шақырыңыз. Сатушы токенімен PATCH /orders/{id} арқылы күйін өзгертіңіз. Екі аккаунтпен толық сценарий [интеграциялық тестте](../../scripts/integration.py) берілген.
