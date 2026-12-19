# Дүкен ұсыныстарын импорттау

[Схема мен байланыстар](../../database/README.md). Барлық баға бүтін теңгемен сақталады. offers көрінісі қорда бар жергілікті ұсыныстарды және available=true сыртқы ұсыныстарды біріктіреді. Сыртқы ұсынысқа тапсырыс берілмейді.

Сенімді дүкеннің CSV дерегін төмендегі форматта дайындаңыз. product_id мәні каталогта болуы керек. Мысалдағы 1 нөмірін тексеріңіз.

```csv
source,base_url,product_id,url,price,location,available
Sample,https://shop.example,1,https://shop.example/42,285000,Almaty,true
```

```sh
docker compose cp database/import.sql postgres:/tmp/import.sql
docker compose exec -T postgres psql -U pitch -d pitch -v ON_ERROR_STOP=1 -f /tmp/import.sql <offers.csv
```

Бір дүкендегі бір URL сол тауарға бекітіледі. Қайта импорт бағаны, қаланы және қолжетімділікті жаңартады. Тізімнен шыққан ұсынысты available=false деп жіберіңіз. Импорт автоматты түрде дүкенге қосылмайды.
