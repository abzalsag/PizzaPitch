-- name: Register :one
INSERT INTO users(email,password_hash) VALUES ($1,$2) RETURNING id,email,role,version;
-- name: Login :one
SELECT * FROM users WHERE email=$1;
-- name: Account :one
SELECT id,email,role,version FROM users WHERE id=$1;
-- name: Logout :exec
UPDATE users SET version=version+1 WHERE id=$1;
-- name: Seller :one
WITH promoted AS (UPDATE users SET role=CASE WHEN role='admin' THEN role ELSE 'seller' END WHERE users.id=$1 RETURNING users.id)
INSERT INTO sellers(user_id,name,kind) SELECT id,$2,$3 FROM promoted RETURNING *;
-- name: Categories :many
SELECT * FROM categories ORDER BY name;
-- name: CreateProduct :one
INSERT INTO products(category_id,name,brand,description) VALUES ($1,$2,$3,$4) RETURNING *;
-- name: Publish :one
INSERT INTO listings(seller_id,product_id,price,stock,location) VALUES ((SELECT id FROM sellers WHERE user_id=$1),$2,$3,$4,$5) RETURNING *;
-- name: Save :exec
INSERT INTO favorites(user_id,product_id) VALUES ($1,$2) ON CONFLICT DO NOTHING;
-- name: Unsave :exec
DELETE FROM favorites WHERE user_id=$1 AND product_id=$2;
-- name: Favorites :many
SELECT p.* FROM products p JOIN favorites f ON p.id=f.product_id WHERE f.user_id=$1 ORDER BY p.id;
-- name: Reserve :one
UPDATE listings SET stock=stock-sqlc.arg(quantity)::int WHERE id=sqlc.arg(listing_id) AND stock>=sqlc.arg(quantity) RETURNING price;
-- name: NewOrder :one
INSERT INTO orders(user_id) VALUES ($1) RETURNING *;
-- name: AddItem :exec
INSERT INTO order_items(order_id,listing_id,quantity,unit_price) VALUES ($1,$2,$3,$4);
