BEGIN;
ALTER TABLE products ADD COLUMN specs jsonb NOT NULL DEFAULT '{}', ADD COLUMN sample boolean NOT NULL DEFAULT false;
ALTER TABLE external_sources ADD COLUMN logo text NOT NULL DEFAULT '', ADD COLUMN kind text NOT NULL DEFAULT 'market';
ALTER TABLE external_products ADD COLUMN sample boolean NOT NULL DEFAULT false;
ALTER TABLE reviews ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
CREATE TABLE profiles (
 user_id bigint PRIMARY KEY REFERENCES users, display_name text NOT NULL CHECK(length(display_name) BETWEEN 1 AND 60),
 city text NOT NULL, alerts boolean NOT NULL DEFAULT true, local_first boolean NOT NULL DEFAULT true
);
CREATE TABLE demo_payments (
 id bigserial PRIMARY KEY, user_id bigint NOT NULL REFERENCES users,
 order_id bigint UNIQUE REFERENCES orders, external_id bigint REFERENCES external_products,
 product_id bigint NOT NULL REFERENCES products, seller text NOT NULL, city text NOT NULL,
 amount bigint NOT NULL CHECK(amount>0), quantity int NOT NULL CHECK(quantity BETWEEN 1 AND 20),
 method text NOT NULL CHECK(method IN ('card','qr')), delivery text NOT NULL CHECK(delivery IN ('pickup','courier')),
 request_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,request_id), CHECK(num_nonnulls(order_id,external_id)=1)
);
CREATE INDEX review_product ON reviews(product_id);
CREATE INDEX payments_by_buyer ON demo_payments(user_id,created_at DESC);
CREATE OR REPLACE VIEW offers AS
 SELECT l.product_id,l.id AS listing_id,s.name AS seller,s.kind AS seller_type,l.price,l.location,NULL::text AS url,
 NULL::bigint AS external_id, NULL::bigint AS source_id, l.stock, false AS sample, s.id AS seller_id
 FROM listings l JOIN sellers s ON l.seller_id=s.id WHERE l.stock>0
 UNION ALL
 SELECT e.product_id,NULL,x.name,'external',e.price,e.location,e.url,e.id,e.source_id,NULL,e.sample,NULL
 FROM external_products e JOIN external_sources x ON e.source_id=x.id WHERE e.available;
COMMIT;
