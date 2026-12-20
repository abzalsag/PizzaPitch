package handler

import (
	"net/http"
	"strconv"
)

// Count products once even when several sellers offer the same model.
func (a *API) brands(r *http.Request) (any, error) {
	q := r.URL.Query()
	photos := false
	if raw := q.Get("photos"); raw != "" {
		var err error
		photos, err = strconv.ParseBool(raw)
		if err != nil {
			return nil, invalid
		}
	}
	return a.Rows(r.Context(), `SELECT p.brand AS name,count(*) AS total
 FROM products p JOIN categories c ON c.id=p.category_id
 WHERE btrim(p.brand)<>'' AND ($1='' OR c.name=$1)
 AND (NOT $4::boolean OR coalesce(p.specs->>'_photo','')<>'')
 AND EXISTS (SELECT 1 FROM offers o WHERE o.product_id=p.id
 AND ($2='' OR lower(o.location)=lower($2))
 AND ($3='' OR 'm'||o.source_id::text=$3 OR 's'||o.seller_id::text=$3))
 GROUP BY p.brand ORDER BY total DESC,lower(p.brand),p.brand`,
		q.Get("category"), q.Get("location"), q.Get("source"), photos)
}
