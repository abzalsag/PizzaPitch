package handler

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/redis/go-redis/v9"
	"golang.org/x/crypto/bcrypt"
	"golang.org/x/net/websocket"
	"io"
	"log"
	"net/http"
	"net/mail"
	db "pizzapitch/db/sqlc"
	"pizzapitch/internal/config"
	"pizzapitch/internal/repository"
	"pizzapitch/internal/service"
	ws "pizzapitch/internal/websocket"
	"strconv"
	"strings"
	"time"
)

type M = map[string]any
type API struct {
	*repository.Store
	config.Config
	key   service.Key
	hub   ws.Hub
	cache *redis.Client
}
type problem struct {
	code int
	msg  string
}

func (p problem) Error() string { return p.msg }

var invalid = problem{400, "invalid request"}
var denied = problem{401, "invalid credentials or session"}
var forbidden = problem{403, "permission denied"}
var ok = M{"ok": true}

func decode(r *http.Request, v any) error {
	d := json.NewDecoder(r.Body)
	d.DisallowUnknownFields()
	if d.Decode(v) != nil || d.Decode(new(any)) != io.EOF {
		return invalid
	}
	return nil
}

func New(c config.Config, s *repository.Store) http.Handler {
	a := &API{Store: s, Config: c, key: service.Key(c.Secret)}
	if c.Redis != "" {
		a.cache = redis.NewClient(&redis.Options{Addr: c.Redis, Protocol: 2, MaxRetries: -1, DialTimeout: time.Second, ReadTimeout: time.Second})
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /p/{id}", a.page)
	mux.HandleFunc("GET /sitemap.xml", a.siteMap)
	mux.Handle("GET /ws", websocket.Handler(func(conn *websocket.Conn) {
		a.hub.Listen(conn, func(token string) int64 { u, _ := a.session(context.Background(), token); return u.ID })
	}))
	for _, pattern := range []string{
		"GET /health",
		"GET /brands", "GET /stores", "GET /products/{id}/reviews", "PUT /products/{id}/reviews", "PUT /profile", "POST /checkout", "GET /payments",
		"POST /auth/register",
		"POST /auth/login",
		"POST /auth/logout",
		"GET /me",
		"POST /sellers",
		"GET /sellers/me",
		"GET /categories",
		"GET /products",
		"GET /products/{id}",
		"GET /products/{id}/offers",
		"GET /products/{id}/history",
		"POST /products",
		"GET /listings",
		"POST /listings",
		"PATCH /listings/{id}",
		"GET /favorites",
		"PUT /favorites/{id}",
		"DELETE /favorites/{id}",
		"GET /orders",
		"POST /orders",
		"PATCH /orders/{id}",
		"POST /search",
		"POST /search/understand",
		"POST /products/match",
		"POST /assistant/chat",
	} {
		method, path, _ := strings.Cut(pattern, " ")
		if path != "/health" {
			path = "/api/v1" + path
		}
		mux.HandleFunc(method+" "+path, func(w http.ResponseWriter, r *http.Request) {
			r.Body = http.MaxBytesReader(w, r.Body, 128<<10)
			data, e := a.run(pattern, r)
			w.Header().Set("Content-Type", "application/json")
			if e != nil {
				p := problem{500, "internal error"}
				var pg *pgconn.PgError
				switch {
				case errors.As(e, &p):
				case errors.Is(e, pgx.ErrNoRows):
					p = problem{404, "not found or unavailable"}
				case errors.As(e, &pg) && strings.HasPrefix(pg.Code, "23"):
					p = problem{409, "data conflict or constraint violation"}
				default:
					log.Print(e)
				}
				w.WriteHeader(p.code)
				data = M{"error": p.msg}
			}
			json.NewEncoder(w).Encode(data)
		})
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if o := r.Header.Get("Origin"); o != "" && o != c.Origin {
			http.Error(w, "origin denied", 403)
			return
		}
		w.Header().Set("Access-Control-Allow-Origin", c.Origin)
		w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS")
		if r.Method == "OPTIONS" {
			w.WriteHeader(204)
			return
		}
		mux.ServeHTTP(w, r)
	})
}

func (a *API) session(ctx context.Context, token string) (db.AccountRow, error) {
	c, e := a.key.Read(token)
	if e != nil {
		return db.AccountRow{}, denied
	}
	u, e := a.Account(ctx, c.ID)
	if e != nil || u.Version != c.Version {
		return db.AccountRow{}, denied
	}
	return u, nil
}

func (a *API) auth(r *http.Request, register bool) (any, error) {
	var b struct{ Email, Password string }
	if decode(r, &b) != nil {
		return nil, invalid
	}
	email := strings.ToLower(strings.TrimSpace(b.Email))
	addr, e := mail.ParseAddress(email)
	if e != nil || addr.Address != email || len(email) > 254 || len(b.Password) < 8 || len(b.Password) > 72 {
		return nil, invalid
	}
	var id int64
	var version int32
	if register {
		hash, e := bcrypt.GenerateFromPassword([]byte(b.Password), bcrypt.DefaultCost)
		if e != nil {
			return nil, e
		}
		u, e := a.Register(r.Context(), db.RegisterParams{Email: email, PasswordHash: string(hash)})
		if e != nil {
			return nil, e
		}
		id = u.ID
	} else {
		u, e := a.Login(r.Context(), email)
		if e != nil || bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(b.Password)) != nil {
			return nil, denied
		}
		id = u.ID
		version = u.Version
	}
	token, e := a.key.Issue(id, version)
	return M{"token": token, "id": id}, e
}

func (a *API) run(route string, r *http.Request) (any, error) {
	ctx := r.Context()
	id, e := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if strings.Contains(route, "{id}") && (e != nil || id < 1) {
		return nil, invalid
	}
	switch route {
	case "GET /health":
		if a.Pool.Ping(ctx) != nil {
			return nil, problem{503, "database unavailable"}
		}
		return ok, nil
	case "POST /auth/register", "POST /auth/login":
		return a.auth(r, route == "POST /auth/register")
	case "GET /brands":
		return a.brands(r)
	case "GET /stores":
		return a.Rows(ctx, `SELECT 'm'||s.id AS code,s.name,s.logo,s.kind,count(distinct e.product_id) AS total, array_agg(distinct e.location) AS cities FROM external_sources s JOIN external_products e ON e.source_id=s.id WHERE e.available GROUP BY s.id
 UNION ALL SELECT 's'||s.id,s.name,'',s.kind,count(distinct l.product_id),array_agg(distinct l.location) FROM sellers s JOIN listings l ON l.seller_id=s.id WHERE l.stock>0 GROUP BY s.id ORDER BY total DESC,name`)
	case "GET /products/{id}/reviews":
		return a.Rows(ctx, `SELECT coalesce(nullif(p.display_name,''),'Сатып алушы') AS author,r.rating,r.body,r.updated_at FROM reviews r LEFT JOIN profiles p ON r.user_id=p.user_id WHERE r.product_id=$1 ORDER BY r.updated_at DESC LIMIT 100`, id)
	case "GET /categories":
		return a.Categories(ctx)
	case "GET /products", "POST /search":
		return a.search(r)
	case "POST /products/match":
		return a.match(r)
	case "POST /search/understand", "POST /assistant/chat":
		return a.ai(ctx, r.URL.Path, r.Body, r.Header.Get("Accept-Language"))
	case "GET /products/{id}":
		var p json.RawMessage
		e := a.Pool.QueryRow(ctx, "SELECT to_jsonb(p)||jsonb_build_object('category',c.name) FROM products p JOIN categories c ON p.category_id=c.id WHERE p.id=$1", id).Scan(&p)
		return p, e
	case "GET /products/{id}/offers":
		return a.Rows(ctx, "SELECT * FROM offers WHERE product_id=$1 ORDER BY price,seller", id)
	case "GET /products/{id}/history":
		return a.Rows(ctx, `SELECT h.*,o.location,o.seller,o.sample FROM offers o
        CROSS JOIN LATERAL (
          SELECT * FROM price_history ph
          WHERE ph.listing_id=o.listing_id OR ph.external_product_id=o.external_id
          ORDER BY ph.recorded_at DESC, ph.id DESC LIMIT 120
        ) h WHERE o.product_id=$1 ORDER BY h.recorded_at DESC,h.id DESC`, id)
	}
	token, present := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
	if !present {
		return nil, denied
	}
	u, e := a.session(ctx, token)
	if e != nil {
		return nil, e
	}
	admin := u.Role == "admin"
	switch route {
	case "GET /me":
		var profile json.RawMessage
		e := a.Pool.QueryRow(ctx, `SELECT jsonb_build_object('email',u.email,'id',u.id,'role',u.role,'display_name',coalesce(p.display_name,''),'city',coalesce(p.city,''),'alerts',coalesce(p.alerts,true),'local_first',coalesce(p.local_first,true)) FROM users u LEFT JOIN profiles p ON p.user_id=u.id WHERE u.id=$1`, u.ID).Scan(&profile)
		return profile, e
	case "PUT /profile":
		var b struct {
			Name   string `json:"display_name"`
			City   string
			Alerts bool
			Local  bool `json:"local_first"`
		}
		if decode(r, &b) != nil || len(b.City) > 80 || strings.TrimSpace(b.Name) == "" {
			return nil, invalid
		}
		_, e := a.Pool.Exec(ctx, `INSERT INTO profiles(user_id,display_name,city,alerts,local_first) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id) DO UPDATE SET display_name=$2,city=$3,alerts=$4,local_first=$5`, u.ID, strings.TrimSpace(b.Name), b.City, b.Alerts, b.Local)
		return ok, e
	case "PUT /products/{id}/reviews":
		var b struct {
			Rating int
			Body   string
		}
		if decode(r, &b) != nil || b.Rating < 1 || b.Rating > 5 || len(b.Body) > 4000 || strings.TrimSpace(b.Body) == "" {
			return nil, invalid
		}
		_, e := a.Pool.Exec(ctx, `INSERT INTO reviews(user_id,product_id,rating,body) VALUES($1,$2,$3,$4) ON CONFLICT(user_id,product_id) DO UPDATE SET rating=$3,body=$4,updated_at=now()`, u.ID, id, b.Rating, strings.TrimSpace(b.Body))
		return ok, e
	case "POST /checkout":
		return a.checkout(r, u.ID)
	case "GET /payments":
		return a.Rows(ctx, `SELECT d.*,p.name,o.status FROM demo_payments d JOIN products p ON p.id=d.product_id LEFT JOIN orders o ON o.id=d.order_id WHERE d.user_id=$1 ORDER BY d.id DESC`, u.ID)
	case "POST /auth/logout":
		return ok, a.Logout(ctx, u.ID)
	case "POST /sellers":
		var b db.SellerParams
		if decode(r, &b) != nil {
			return nil, invalid
		}
		b.ID = u.ID
		return a.Seller(ctx, b)
	case "GET /sellers/me":
		return a.Rows(ctx, "SELECT * FROM sellers WHERE user_id=$1", u.ID)
	case "GET /favorites":
		return a.Favorites(ctx, u.ID)
	case "PUT /favorites/{id}":
		return ok, a.Save(ctx, db.SaveParams{UserID: u.ID, ProductID: id})
	case "DELETE /favorites/{id}":
		return ok, a.Unsave(ctx, db.UnsaveParams{UserID: u.ID, ProductID: id})
	case "GET /orders":
		return a.Rows(ctx, `SELECT o.*,i.listing_id,i.quantity,i.unit_price,d.size FROM orders o LEFT JOIN demo_payments d ON d.order_id=o.id JOIN order_items i ON i.order_id=o.id JOIN listings l ON l.id=i.listing_id JOIN sellers s ON s.id=l.seller_id WHERE o.user_id=$1 OR s.user_id=$1 OR $2 ORDER BY o.id DESC`, u.ID, admin)
	case "POST /orders":
		var b struct {
			Listing  int64 `json:"listing_id"`
			Quantity int32
		}
		if decode(r, &b) != nil || b.Quantity < 1 || b.Quantity > 100 || b.Listing < 1 {
			return nil, invalid
		}
		o, e := a.Order(ctx, u.ID, b.Listing, b.Quantity)
		if e == nil {
			a.invalidate(ctx)
		}
		return o, e
	}
	if u.Role != "seller" && !admin {
		return nil, forbidden
	}
	switch route {
	case "POST /products":
		var b struct {
			db.CreateProductParams
			Specs map[string]string `json:"specs"`
		}
		if decode(r, &b) != nil || strings.TrimSpace(b.Brand) == "" {
			return nil, invalid
		}
		if len(b.Specs) > 30 || len(b.Description) > 5000 {
			return nil, invalid
		}
		// Photo attribution and illustration metadata belong to the curated feed.
		for key := range b.Specs {
			if strings.HasPrefix(key, "_") {
				delete(b.Specs, key)
			}
		}
		if b.Specs == nil {
			b.Specs = map[string]string{}
		}
		var data json.RawMessage
		e := a.Pool.QueryRow(ctx, `INSERT INTO products(category_id,name,brand,description,specs) VALUES($1,$2,$3,$4,$5) RETURNING to_jsonb(products)`, b.CategoryID, b.Name, b.Brand, b.Description, b.Specs).Scan(&data)
		return data, e
	case "GET /listings":
		return a.Rows(ctx, "SELECT l.* FROM listings l JOIN sellers s ON s.id=l.seller_id WHERE s.user_id=$1 OR $2 ORDER BY l.id", u.ID, admin)
	case "POST /listings":
		var b db.PublishParams
		if decode(r, &b) != nil {
			return nil, invalid
		}
		b.UserID = u.ID
		l, e := a.Publish(ctx, b)
		if e == nil {
			a.invalidate(ctx)
		}
		return l, e
	case "PATCH /listings/{id}":
		var b struct {
			Price *int64
			Stock *int32
		}
		if decode(r, &b) != nil || b.Price == nil && b.Stock == nil {
			return nil, invalid
		}
		var product, price int64
		e := a.Pool.QueryRow(ctx, `UPDATE listings l SET price=coalesce($1,l.price),stock=coalesce($2,l.stock) FROM sellers s WHERE l.seller_id=s.id AND l.id=$3 AND (s.user_id=$4 OR $5) RETURNING l.product_id,l.price`, b.Price, b.Stock, id, u.ID, admin).Scan(&product, &price)
		if e == nil {
			a.invalidate(ctx)
			if b.Price != nil {
				a.hub.Send(0, M{"type": "price", "listing_id": id, "product_id": product, "price": price})
			}
		}
		return ok, e
	case "PATCH /orders/{id}":
		var b struct{ Status string }
		if decode(r, &b) != nil {
			return nil, invalid
		}
		buyer, e := a.Status(ctx, id, u.ID, admin, b.Status)
		if e == nil {
			a.invalidate(ctx)
			a.hub.Send(buyer, M{"type": "order", "id": id, "status": b.Status})
		}
		return ok, e
	}
	return nil, forbidden
}
