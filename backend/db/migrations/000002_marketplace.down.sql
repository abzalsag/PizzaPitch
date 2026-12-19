BEGIN;
DROP VIEW offers;
DROP TABLE demo_payments,profiles;
DROP INDEX review_product;
ALTER TABLE reviews DROP COLUMN updated_at;
ALTER TABLE products DROP COLUMN specs, DROP COLUMN sample;
ALTER TABLE external_products DROP COLUMN sample;
ALTER TABLE external_sources DROP COLUMN logo, DROP COLUMN kind;
CREATE VIEW offers AS
 SELECT l.product_id,l.id AS listing_id,s.name AS seller,s.kind AS seller_type,l.price,l.location,NULL::text AS url
 FROM listings l JOIN sellers s ON l.seller_id=s.id WHERE l.stock>0
 UNION ALL
 SELECT e.product_id,NULL,x.name,'external',e.price,e.location,e.url FROM external_products e JOIN external_sources x ON e.source_id=x.id WHERE e.available;
COMMIT;
