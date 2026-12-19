BEGIN;
DROP VIEW offers;
DROP TABLE price_history,reviews,favorites,order_items,orders,external_products,external_sources,listings,products,categories,sellers,users;
DROP FUNCTION save_price();
COMMIT;
