-- Only the synthetic demo feed gets a simulated past. The trigger keeps recording
-- real changes, and repeat setup leaves any existing history untouched.
BEGIN;
WITH base AS (
 SELECT e.id, e.price, min(h.recorded_at) AS first_seen
 FROM external_products e JOIN price_history h ON h.external_product_id=e.id
 WHERE e.sample AND e.available AND e.url LIKE 'https://demo.example/%'
 GROUP BY e.id,e.price HAVING count(*)=1
)
INSERT INTO price_history(external_product_id,price,recorded_at)
 SELECT id, greatest(1,round(price * (1 + ((id%9)-3)*0.003*days/7
    + 0.024*sin(days*0.7 + id%23) + 0.013*cos(days+id%11)))::bigint),
 first_seen - days * interval '1 day'
 FROM base CROSS JOIN unnest(ARRAY[30,25,20,15,10,7,5,3,2,1]) AS days;
COMMIT;
