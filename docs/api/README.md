# API келісімі

[Go OpenAPI](../../backend/api/openapi.yaml) барлық 32 REST операциясын сипаттайды. Негізгі адрес `http://localhost:18089/api/v1`. Жауап JSON. Сәтті операциялар HTTP 200 қайтарады. Қате үлгісі `{"error":"invalid request"}`. 400 сұрау қатесін, 401 жарамсыз сессияны, 403 рұқсаттың жоқтығын, 404 ресурс немесе қор табылмағанын, 409 база шектеуін, 502 AI сервисінің қатесін көрсетеді.

## Аккаунт пен сату

POST /auth/register және /auth/login үшін email және 8–72 байт құпиясөз жіберіңіз. Жауаптағы token мәнін `Authorization: Bearer <token>` тақырыбына қойыңыз. JWT 12 сағат жарамды. POST /auth/logout барлық сессияны жабады. GET /me ағымдағы аккаунтты көрсетеді. Әкімші рөлін тек база операторы тағайындайды.

POST /sellers жеке немесе бизнес профиль ашады. GET /sellers/me сол профильді қайтарады. Сатушы GET /categories тізімінен санатты таңдап POST /products және POST /listings орындайды. GET /listings өзінің ұсыныстарын, әкімшіге барлық ұсынысты көрсетеді. PATCH /listings/{id} арқылы баға немесе қор өзгереді.

## Іздеу

GET /products сұрауына q, category, brand, min_price, max_price, location, seller_type және sort параметрлері беріледі. seller_type мәндері private, business, external. sort мәндері price_asc немесе price_desc. Сервис ең арзан сәйкес ұсыныс бағасын және ұсыныс санын көрсетіп, 1000 тауарға дейін қайтарады. POST /search дәл осы нәтижені табиғи тілдегі query арқылы алады.

GET /products/{id} сипаттаманы, /offers барлық қолжетімді ұсынысты баға ретімен, /history соңғы 100 бағаны көрсетеді. PUT немесе DELETE /favorites/{id} таңдаулы тауарды қосады не өшіреді. GET /favorites тізімді қайтарады.

## Тапсырыс және WebSocket

POST /orders бір жергілікті ұсыныс үшін 1–100 данаға тапсырыс қабылдайды. GET /orders сатып алушыға өз тапсырыстарын, сатушыға өзіне түскен тапсырыстарды да көрсетеді. Әкімші барлық тапсырысты көреді. PATCH /orders/{id} сатушыға немесе әкімшіге pending күйін shipped не cancelled, shipped күйін delivered етіп өзгертуге мүмкіндік береді.

```js
const ws = new WebSocket("ws://localhost:18089/ws")
ws.onopen = () => ws.send(token)
ws.onmessage = event => console.log(JSON.parse(event.data))
```

Алғашқы 5 секундта JWT мәтінін жіберіңіз. Сервер ready оқиғасын қайтарады. Баға туралы `{"type":"price","listing_id":1,"product_id":1,"price":275000}` оқиғасын қосылған барлық қолданушы алады. Тапсырыс күйін `{"type":"order","id":1,"status":"shipped"}` тек сатып алушы алады.

## FastAPI

[Интерактивті құжаттама](http://localhost:8000/docs) мен [OpenAPI JSON](http://localhost:8000/openapi.json) сервис қосылғанда ашылады. GET /health провайдердің бапталғанын көрсетеді. Go қалған үш операцияны дәл сол /api/v1 адресімен жібереді. FastAPI жарамсыз дерекке 422, каталогқа қосыла алмаса 503 қайтарады.

| POST | Сұрау үлгісі | Жауап үлгісі |
|---|---|---|
| /search/understand | `{"query":"Алматыда 300 мыңға дейін айфон керек"}` | `{"brand":"Apple","model":"iphone","category":"smartphone","location":"Almaty","min_price":null,"max_price":300000,"seller_type":null,"currency":"KZT"}` |
| /products/match | `{"product":{"id":1,"name":"iPhone 15"},"candidates":[{"id":2,"name":"Айфон 15"}]}` | `{"matches":[{"id":2,"score":1.0}]}` |
| /assistant/chat | `{"query":"Телефон керек"}` | `{"answer":"Тауар табылмады.","product_ids":[]}` бос каталог үшін |

Модельге қолжетімді құралдар тек оқиды. search_products сүзгі қолданады, compare_products төртке дейін тауарды қатар береді. get_product_details, get_available_offers және get_price_history бір тауарға қатысты деректі алады. Кілтсіз режимде атау ұқсастығын нормаланған сөздер бойынша есептейміз. Балл ықтималдықты білдірмейді.

## Витрина, профиль және демо чектер

GET /stores дүкеннің code, logo, kind және total мәндерін береді. GET /products?source=m5 сияқты сүзгіге тізімнен алынған кодты жіберіңіз. s префиксі платформадағы сатушыны білдіреді. Каталогтағы қалалар ағылшын транслитерациясымен сақталады.

PUT /profile display_name, city, alerts және local_first мәндерін жаңартады. GET /me осы баптауларды қайтарады. GET /products/{id}/reviews ашық пікірлерді оқиды. PUT /products/{id}/reviews бір автордың rating және body мәндерін сақтайды. Жаңа тауардың specs объектісіне сипаттамаларды кілт және мәтін түрінде беріңіз.

POST /checkout JWT талап етеді. listing_id немесе demo external_id екеуінің біреуін, бірлік бағасын, 1–20 дана санын және бірегей request_id UUID мәнін жіберіңіз. Бір сұрауды қайталау бұрынғы чекті қайтарады. Сервер дерекқордағы баға мен қорды тексереді. Тек жергілікті ұсыныс үшін тапсырыс қалыптасады. GET /payments жеке чектерді көрсетеді. Қонақтың демо чегі серверге жіберілмейді.

GEO беті /p/{id} серверде HTML, canonical және JSON-LD Product, Offer деректерімен құрылады. /sitemap.xml тек демо емес, қолжетімді ұсынысы бар тауарлардан тұрады. Өндірісте FRONTEND_ORIGIN мәнін ашық HTTPS доменіне ауыстыру қажет. Локал демо сыртқы индекстеуге қолжетімсіз.

Дүкендер тізімін құрастырғанда [Forbes Kazakhstan](https://forbes.kz/articles/kak-lokalnye-marketpleysy-v-kazahstane-vyzhivayut-pod-davleniem-gigantov) және [Tribune](https://tribune.kz/kto-vyigryvaet-borbu-za-pokupatelya-kaspi-wildberries-ili-kitajskie-marketplejsy/) материалдары ескерілді. Дүкен белгішелері Google S2 қызметі арқылы домен бойынша алынды. Домендер database/demo.sql ішінде көрсетілген. Сервисте дүкендердің тірі API-лары қосылмаған.

## Киім мен аяқ киім

GET /stores әр сатушының cities тізімін береді. Бұл демо ұсыныстар қолжетімді қалалар. Физикалық филиал мен нақты қойманы білдірмейді. Дүкенді таңдағанда тек сол дүкен мен қаладағы бағалар көрсетіледі. Бренд сүзгісін қолданғанда тауар бірнеше дүкеннен ізделеді.

GET /products және POST /search сұраулары size, color, source және location параметрлерін бірге қабылдайды. Мысалы, `GET /api/v1/products?brand=Zara&location=Almaty&size=M`. Демо киімнің өлшемдері products.specs ішіндегі «Өлшемдер» жолында үтір және бос орынмен бөлінеді. Тауардың өлшемдері бар болса, POST /checkout денесіндегі size сол тізімде болуы керек. Таңдау demo_payments кестесінде сақталады. Нақты қалдық өлшемге бөлек бөлінбеген.

Демо витринаны дайындағанда [Dostyk Plaza](https://dostykplaza.kz/), [Forum Almaty](https://forumalmaty.kz/) және [Forbes Kazakhstan](https://forbes.kz/articles/inditex-sozdaet-v-kazahstane-logisticheskiy-hab-dlya-tsentralnoy-azii-fa8497) материалдары қаралды. Логотиптердің [дереккөздері](logos.md).

### Бағаны қала мен дүкен бойынша салыстыру

`GET /api/v1/products/{id}/history` әр қолжетімді ұсыныстың соңғы 120 жазбасын жаңасынан бастап береді. Жергілікті ұсынысты `listing_id`, сыртқы ұсынысты `external_product_id` арқылы ажыратамыз. Графикте кезең алдындағы соңғы баға бастапқы мән ретінде алынады. Бұрынғы баға белгісіз болса, сызық алғашқы жазбадан басталады. Айырма жеткізу ақысын қамтымайды.

`database/price-trends.sql` тек demo.example арнасындағы бір жазбасы бар демо ұсыныстарға модельденген тарих қосады. Сатушылардың өз бағаларын PostgreSQL триггері тіркейді. Жария тауар беттеріндегі AggregateOffer құрылымына тек демо емес ұсыныстар кіреді.

График есебін Node.js 24 ортасында `cd frontend && node --test tests/prices.test.mjs` командасымен тексеруге болады.
