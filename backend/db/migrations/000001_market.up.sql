BEGIN;
CREATE TABLE users (
 id bigserial PRIMARY KEY, email text UNIQUE NOT NULL CHECK(email=lower(email)),
 password_hash text NOT NULL, role text NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','seller','admin')),
 version int NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE sellers (
 id bigserial PRIMARY KEY, user_id bigint UNIQUE NOT NULL REFERENCES users,
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
 kind text NOT NULL CHECK(kind IN ('private','business'))
);
CREATE TABLE categories (id bigserial PRIMARY KEY, name text NOT NULL UNIQUE);
CREATE TABLE products (
 id bigserial PRIMARY KEY, category_id bigint NOT NULL REFERENCES categories,
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 180),
 brand text NOT NULL, description text NOT NULL DEFAULT '', UNIQUE(category_id,brand,name)
);
CREATE INDEX product_brand ON products(lower(brand));
CREATE TABLE listings (
 id bigserial PRIMARY KEY, product_id bigint NOT NULL REFERENCES products, seller_id bigint NOT NULL REFERENCES sellers,
 price bigint NOT NULL CHECK(price BETWEEN 1 AND 10000000000), stock int NOT NULL CHECK(stock>=0),
 location text NOT NULL CHECK(length(trim(location)) BETWEEN 1 AND 100), UNIQUE(product_id,seller_id,location)
);
CREATE INDEX seller_listings ON listings(seller_id);
CREATE TABLE external_sources (id bigserial PRIMARY KEY,name text UNIQUE NOT NULL,base_url text NOT NULL);
CREATE TABLE external_products (
 id bigserial PRIMARY KEY, source_id bigint NOT NULL REFERENCES external_sources, product_id bigint NOT NULL REFERENCES products,
 url text NOT NULL, price bigint NOT NULL CHECK(price BETWEEN 1 AND 10000000000), available boolean NOT NULL DEFAULT true,
 location text NOT NULL, UNIQUE(source_id,url)
);
CREATE INDEX source_product ON external_products(product_id);
CREATE TABLE orders (
 id bigserial PRIMARY KEY, user_id bigint NOT NULL REFERENCES users, status text NOT NULL DEFAULT 'pending'
 CHECK(status IN ('pending','shipped','delivered','cancelled')),created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customer_orders ON orders(user_id,id DESC);
CREATE TABLE order_items (
 order_id bigint REFERENCES orders,listing_id bigint REFERENCES listings,quantity int NOT NULL CHECK(quantity BETWEEN 1 AND 100),
 unit_price bigint NOT NULL CHECK(unit_price>0),PRIMARY KEY(order_id,listing_id)
);
CREATE INDEX listing_orders ON order_items(listing_id);
CREATE TABLE favorites (user_id bigint REFERENCES users,product_id bigint REFERENCES products,PRIMARY KEY(user_id,product_id));
CREATE TABLE reviews (user_id bigint REFERENCES users,product_id bigint REFERENCES products,rating smallint NOT NULL CHECK(rating BETWEEN 1 AND 5),body text NOT NULL,PRIMARY KEY(user_id,product_id));
CREATE TABLE price_history (
 id bigserial PRIMARY KEY,listing_id bigint REFERENCES listings,external_product_id bigint REFERENCES external_products,
 price bigint NOT NULL CHECK(price>0), recorded_at timestamptz NOT NULL DEFAULT now(),
 CHECK(num_nonnulls(listing_id,external_product_id)=1)
);
CREATE INDEX historical_listing ON price_history(listing_id,recorded_at);
CREATE INDEX historical_external ON price_history(external_product_id,recorded_at);
CREATE FUNCTION save_price() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' OR NEW.price<>OLD.price THEN
 INSERT INTO price_history(listing_id,external_product_id,price)
 VALUES(CASE WHEN TG_TABLE_NAME='listings' THEN NEW.id END, CASE WHEN TG_TABLE_NAME='external_products' THEN NEW.id END, NEW.price);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER track_local AFTER INSERT OR UPDATE OF price ON listings FOR EACH ROW EXECUTE FUNCTION save_price();
CREATE TRIGGER track_external AFTER INSERT OR UPDATE OF price ON external_products FOR EACH ROW EXECUTE FUNCTION save_price();
CREATE VIEW offers AS
 SELECT l.product_id,l.id AS listing_id,s.name AS seller,s.kind AS seller_type,l.price,l.location,NULL::text AS url
 FROM listings l JOIN sellers s ON l.seller_id=s.id WHERE l.stock>0
 UNION ALL
 SELECT e.product_id,NULL,x.name,'external',e.price,e.location,e.url FROM external_products e JOIN external_sources x ON e.source_id=x.id WHERE e.available;
INSERT INTO categories(name) VALUES ('smartphone'),('laptop'),('headphones'),('tablet'),('watch'),('other');
COMMIT;
