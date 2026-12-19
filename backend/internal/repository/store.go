package repository

import (
	"context"
	"encoding/json"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	db "pizzapitch/db/sqlc"
)

type Store struct {
	*db.Queries
	Pool *pgxpool.Pool
}

func Open(ctx context.Context, url string) (*Store, error) {
	pool, e := pgxpool.New(ctx, url)
	if e != nil {
		return nil, e
	}
	return &Store{db.New(pool), pool}, pool.Ping(ctx)
}
func (s *Store) Rows(ctx context.Context, sql string, args ...any) (json.RawMessage, error) {
	var result json.RawMessage
	err := s.Pool.QueryRow(ctx, "SELECT coalesce(jsonb_agg(t),'[]'::jsonb) FROM ("+sql+") t", args...).Scan(&result)
	return result, err
}

type Filters struct {
	Size     string `json:"size"`
	Color    string `json:"color"`
	Source   string `json:"source"`
	Model    string `json:"model"`
	Brand    string `json:"brand"`
	Category string `json:"category"`
	Location string `json:"location"`
	Kind     string `json:"seller_type"`
	Min      int64  `json:"min_price"`
	Max      int64  `json:"max_price"`
	Sort     string `json:"sort"`
}

func (s *Store) Search(ctx context.Context, f Filters) (json.RawMessage, error) {
	return s.Rows(ctx, `SELECT p.id,p.name,p.brand,c.name AS category,min(o.price) AS price,count(*) AS offer_count, p.sample,p.specs->>'_photo' AS photo,p.specs->>'_shape' AS shape,p.specs->>'Түс' AS color,p.specs->>'Өлшемдер' AS sizes, array_agg(DISTINCT o.location) AS cities,
 (array_agg(o.seller ORDER BY o.price))[1] AS seller,
 (array_agg(o.source_id ORDER BY o.price))[1] AS source_id,
 bool_or(o.listing_id IS NOT NULL) AS local_offer
 FROM products p JOIN categories c ON c.id=p.category_id JOIN offers o ON o.product_id=p.id
 WHERE strpos(lower(p.brand||' '||p.name||' '||coalesce(p.specs->>'Түрі','')),lower($1))>0 AND ($2='' OR lower(p.brand)=lower($2))
 AND ($3='' OR c.name=$3) AND ($4='' OR lower(o.location)=lower($4)) AND ($5='' OR o.seller_type=$5)
 AND o.price >= $6 AND ($7::bigint=0 OR o.price <= $7)
 AND ($9='' OR ('m'||o.source_id::text)=$9 OR ('s'||o.seller_id::text)=$9)
 AND ($10='' OR $10=ANY(string_to_array(p.specs->>'Өлшемдер',', ')))
 AND ($11='' OR p.specs->>'Түс'=$11)
 GROUP BY p.id,c.name ORDER BY CASE WHEN $8='price_desc' THEN -min(o.price) ELSE min(o.price) END,p.id LIMIT 3000`,
		f.Model, f.Brand, f.Category, f.Location, f.Kind, f.Min, f.Max, f.Sort, f.Source, f.Size, f.Color)
}
func (s *Store) Order(ctx context.Context, user, listing int64, n int32) (o db.Order, err error) {
	err = pgx.BeginFunc(ctx, s.Pool, func(tx pgx.Tx) error {
		q := s.WithTx(tx)
		price, e := q.Reserve(ctx, db.ReserveParams{ListingID: listing, Quantity: n})
		if e != nil {
			return e
		}
		o, e = q.NewOrder(ctx, user)
		if e != nil {
			return e
		}
		return q.AddItem(ctx, db.AddItemParams{OrderID: o.ID, ListingID: listing, Quantity: n, UnitPrice: price})
	})
	return
}
func (s *Store) Status(ctx context.Context, id, user int64, admin bool, status string) (buyer int64, err error) {
	err = pgx.BeginFunc(ctx, s.Pool, func(tx pgx.Tx) error {
		var prev string
		e := tx.QueryRow(ctx, `SELECT o.status,o.user_id FROM orders o JOIN order_items i ON i.order_id=o.id JOIN listings l ON l.id=i.listing_id JOIN sellers s ON s.id=l.seller_id WHERE o.id=$1 AND (s.user_id=$2 OR $3) FOR UPDATE OF o`, id, user, admin).Scan(&prev, &buyer)
		if e != nil {
			return e
		}
		if !(prev == "pending" && (status == "cancelled" || status == "shipped") || prev == "shipped" && status == "delivered") {
			return pgx.ErrNoRows
		}
		if status == "cancelled" {
			if _, e = tx.Exec(ctx, `UPDATE listings l SET stock=stock+i.quantity FROM order_items i WHERE i.order_id=$1 AND i.listing_id=l.id`, id); e != nil {
				return e
			}
		}
		_, e = tx.Exec(ctx, "UPDATE orders SET status=$1 WHERE id=$2", status, id)
		return e
	})
	return
}
