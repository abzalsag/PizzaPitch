package handler

import (
	"encoding/json"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"net/http"
	db "pizzapitch/db/sqlc"
)

// Demo-only checkout. No bank details or payment gateway are involved.
func (a *API) checkout(r *http.Request, user int64) (any, error) {
	var b struct {
		Listing                int64  `json:"listing_id"`
		External               int64  `json:"external_id"`
		Request                string `json:"request_id"`
		Price                  int64
		Quantity               int32
		Method, Delivery, Size string
	}
	var key pgtype.UUID
	if decode(r, &b) != nil || key.Scan(b.Request) != nil || !key.Valid || b.Quantity < 1 || b.Quantity > 20 || (b.Listing > 0) == (b.External > 0) || b.Price <= 0 || (b.Method != "card" && b.Method != "qr") || (b.Delivery != "pickup" && b.Delivery != "courier") {
		return nil, invalid
	}
	ctx := r.Context()
	var receipt json.RawMessage
	e := pgx.BeginFunc(ctx, a.Pool, func(tx pgx.Tx) error {
		// Serialize retries per buyer before touching inventory.
		if _, e := tx.Exec(ctx, "SELECT pg_advisory_xact_lock($1)", user); e != nil {
			return e
		}
		e := tx.QueryRow(ctx, "SELECT to_jsonb(d) FROM demo_payments d WHERE user_id=$1 AND request_id=$2", user, key).Scan(&receipt)
		if e == nil {
			return nil
		}
		if e != pgx.ErrNoRows {
			return e
		}
		var product, price int64
		var seller, city string
		var order, external *int64
		if b.Listing > 0 {
			q := a.WithTx(tx)
			price, e = q.Reserve(ctx, db.ReserveParams{ListingID: b.Listing, Quantity: b.Quantity})
			if e != nil {
				return e
			}
			e = tx.QueryRow(ctx, `SELECT l.product_id,s.name,l.location FROM listings l JOIN sellers s ON s.id=l.seller_id WHERE l.id=$1 AND s.user_id<>$2`, b.Listing, user).Scan(&product, &seller, &city)
			if e != nil {
				return e
			}
			o, e := q.NewOrder(ctx, user)
			if e != nil {
				return e
			}
			order = &o.ID
			if e = q.AddItem(ctx, db.AddItemParams{OrderID: o.ID, ListingID: b.Listing, Quantity: b.Quantity, UnitPrice: price}); e != nil {
				return e
			}
		} else {
			external = &b.External
			e = tx.QueryRow(ctx, `SELECT p.product_id,s.name,p.location,p.price FROM external_products p JOIN external_sources s ON p.source_id=s.id WHERE p.id=$1 AND p.sample AND p.available FOR SHARE OF p`, b.External).Scan(&product, &seller, &city, &price)
			if e != nil {
				return e
			}
		}
		var valid bool
		if e = tx.QueryRow(ctx, `SELECT CASE WHEN coalesce(specs->>'Өлшемдер','')='' THEN $2::text='' ELSE $2=ANY(string_to_array(specs->>'Өлшемдер',', ')) END FROM products WHERE id=$1`, product, b.Size).Scan(&valid); e != nil {
			return e
		}
		if !valid {
			return invalid
		}
		if price != b.Price {
			return problem{409, "price changed"}
		}
		return tx.QueryRow(ctx, `INSERT INTO demo_payments(user_id,request_id,order_id,external_id,product_id,seller,city,amount,quantity,method,delivery,size) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING to_jsonb(demo_payments)`, user, key, order, external, product, seller, city, price*int64(b.Quantity), b.Quantity, b.Method, b.Delivery, b.Size).Scan(&receipt)
	})
	if e == nil && b.Listing > 0 {
		a.invalidate(ctx)
	}
	return receipt, e
}
