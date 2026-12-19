package handler

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"pizzapitch/internal/repository"
	"sort"
	"strconv"
	"time"
)

func (a *API) ai(ctx context.Context, path string, body io.Reader, locale ...string) (json.RawMessage, error) {
	bad := problem{502, "AI service unavailable"}
	req, e := http.NewRequestWithContext(ctx, "POST", a.AI+path, body)
	if e != nil {
		return nil, bad
	}
	req.Header.Set("Content-Type", "application/json")
	if len(locale) > 0 {
		switch locale[0] {
		case "kk", "ru", "en":
			req.Header.Set("Accept-Language", locale[0])
		}
	}
	resp, e := (&http.Client{Timeout: 35 * time.Second}).Do(req)
	if e != nil {
		return nil, bad
	}
	defer resp.Body.Close()
	if resp.StatusCode == 422 {
		return nil, invalid
	}
	b, e := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if e != nil || resp.StatusCode != 200 || !json.Valid(b) {
		return nil, bad
	}
	return b, nil
}
func (a *API) invalidate(ctx context.Context) {
	if a.cache != nil {
		a.cache.Incr(ctx, "pitch:revision")
	}
}
func (a *API) search(r *http.Request) (any, error) {
	ctx := r.Context()
	var f repository.Filters
	if r.Method == "POST" {
		b, e := a.ai(ctx, "/api/v1/search/understand", r.Body)
		if e != nil {
			return nil, e
		}
		if json.Unmarshal(b, &f) != nil {
			return nil, invalid
		}
	}
	q := r.URL.Query()
	// Apply explicit filters to the same offers used by natural-language search.
	for k, dst := range map[string]*string{"source": &f.Source, "q": &f.Model, "location": &f.Location, "seller_type": &f.Kind, "brand": &f.Brand, "category": &f.Category, "sort": &f.Sort, "size": &f.Size, "color": &f.Color} {
		if v := q.Get(k); v != "" {
			*dst = v
		}
	}
	for k, dst := range map[string]*int64{"min_price": &f.Min, "max_price": &f.Max} {
		if v := q.Get(k); v != "" {
			n, e := strconv.ParseInt(v, 10, 64)
			if e != nil || n < 1 {
				return nil, invalid
			}
			*dst = n
		}
	}
	if f.Max > 0 && f.Min > f.Max || f.Sort != "" && f.Sort != "price_desc" && f.Sort != "price_asc" {
		return nil, invalid
	}
	var key string
	if a.cache != nil {
		rev, e := a.cache.IncrBy(ctx, "pitch:revision", 0).Result()
		if e == nil {
			b, _ := json.Marshal(f)
			key = fmt.Sprintf("pitch:%d:%x", rev, sha256.Sum256(b))
			if b, e := a.cache.Get(ctx, key).Bytes(); e == nil && json.Valid(b) {
				return json.RawMessage(b), nil
			}
		}
	}
	result, e := a.Search(ctx, f)
	if e == nil && key != "" {
		a.cache.Set(ctx, key, []byte(result), 30*time.Second)
	}
	return result, e
}

// Return only scores for the caller's candidate set, even with a remote provider.
func (a *API) match(r *http.Request) (any, error) {
	raw, e := io.ReadAll(r.Body)
	if e != nil {
		return nil, invalid
	}
	var input struct{ Candidates []struct{ ID int64 } }
	if json.Unmarshal(raw, &input) != nil {
		return nil, invalid
	}
	allowed := make(map[int64]bool)
	for _, c := range input.Candidates {
		if allowed[c.ID] {
			return nil, invalid
		}
		allowed[c.ID] = true
	}
	result, e := a.ai(r.Context(), r.URL.Path, bytes.NewReader(raw))
	if e != nil {
		return nil, e
	}
	var out struct {
		Matches []struct {
			ID    int64   `json:"id"`
			Score float64 `json:"score"`
		} `json:"matches"`
	}
	bad := problem{502, "invalid match scores"}
	if json.Unmarshal(result, &out) != nil || len(out.Matches) != len(allowed) {
		return nil, bad
	}
	for _, score := range out.Matches {
		if !allowed[score.ID] || score.Score < 0 || score.Score > 1 {
			return nil, bad
		}
		delete(allowed, score.ID)
	}
	sort.SliceStable(out.Matches, func(i, j int) bool { return out.Matches[i].Score > out.Matches[j].Score })
	return out, nil
}
