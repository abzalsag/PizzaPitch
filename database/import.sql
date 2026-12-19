-- psql -f database/import.sql < offers.csv
BEGIN;
CREATE TEMP TABLE feed(source text,base_url text,product_id bigint,url text,price bigint,location text,available boolean) ON COMMIT DROP;
\copy feed FROM PSTDIN WITH (FORMAT csv, HEADER true)
INSERT INTO external_sources(name,base_url) SELECT DISTINCT source,base_url FROM feed ON CONFLICT(name) DO NOTHING;
INSERT INTO external_products(source_id,product_id,url,price,location,available)
 SELECT s.id,f.product_id,f.url,f.price,f.location,f.available FROM feed f JOIN external_sources s ON s.name=f.source
 ON CONFLICT(source_id,url) DO UPDATE SET price=excluded.price,location=excluded.location,available=excluded.available;
COMMIT;
