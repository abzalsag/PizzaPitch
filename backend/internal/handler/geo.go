package handler

import (
	"fmt"
	"html/template"
	"net/http"
	"strconv"
	"strings"
)

var productPage = template.Must(template.New("page").Parse(`<!doctype html><html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{{.Name}} · PizzaPitch</title>
<meta name="description" content="{{.Description}}"><link rel="canonical" href="{{.URL}}">{{if .Demo}}<meta name="robots" content="noindex">{{end}}
<script type="application/ld+json">{{.Schema}}</script><link rel="stylesheet" href="/assets/app.css"></head>
<body><div id="root"><main><h1>{{.Name}}</h1><p>{{.Description}}</p>{{range .Offers}}<p>{{.seller.name}} · {{.areaServed}} · {{.price}} ₸</p>{{end}}</main></div>
<script type="module" src="/assets/app.js"></script></body></html>`))

func (a *API) page(w http.ResponseWriter, r *http.Request) {
	id, e := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if e != nil || id < 1 {
		http.NotFound(w, r)
		return
	}
	var name, brand, description string
	var specs map[string]any
	e = a.Pool.QueryRow(r.Context(), "SELECT name,brand,description,specs FROM products WHERE id=$1", id).Scan(&name, &brand, &description, &specs)
	if e != nil {
		http.NotFound(w, r)
		return
	}
	rows, e := a.Pool.Query(r.Context(), "SELECT seller,seller_type,location,price FROM offers WHERE product_id=$1 AND NOT sample ORDER BY price, seller, location", id)
	if e != nil {
		http.Error(w, "database", 500)
		return
	}
	defer rows.Close()
	url := strings.TrimSuffix(a.Origin, "/") + r.URL.Path
	var offers []M
	for rows.Next() {
		var seller, kind, city string
		var price int64
		if rows.Scan(&seller, &kind, &city, &price) != nil {
			http.Error(w, "database", 500)
			return
		}
		typ := "Organization"
		if kind == "private" {
			typ = "Person"
		}
		offers = append(offers, M{"@type": "Offer", "url": url, "price": price, "priceCurrency": "KZT", "availability": "https://schema.org/InStock", "areaServed": city, "eligibleRegion": M{"@type": "City", "name": city, "containedInPlace": M{"@type": "Country", "name": "Kazakhstan"}}, "seller": M{"@type": typ, "name": seller}})
	}
	if rows.Err() != nil {
		http.Error(w, "database", 500)
		return
	}
	properties := []M{}
	for k, v := range specs {
		if !strings.HasPrefix(k, "_") {
			properties = append(properties, M{"@type": "PropertyValue", "name": k, "value": v})
		}
	}
	schema := M{"@context": "https://schema.org", "@type": "Product", "url": url, "name": name, "brand": M{"@type": "Brand", "name": brand}, "description": description, "additionalProperty": properties, "offers": offers}
	if len(offers) > 0 {
		schema["offers"] = M{"@type": "AggregateOffer", "lowPrice": offers[0]["price"], "highPrice": offers[len(offers)-1]["price"], "priceCurrency": "KZT", "offerCount": len(offers), "offers": offers}
	} else {
		delete(schema, "offers")
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	productPage.Execute(w, M{"Name": brand + " " + name, "Description": description, "URL": url, "Demo": len(offers) == 0, "Offers": offers, "Schema": schema})
}
func (a *API) siteMap(w http.ResponseWriter, r *http.Request) {
	rows, e := a.Pool.Query(r.Context(), "SELECT DISTINCT product_id FROM offers WHERE NOT sample ORDER BY product_id")
	if e != nil {
		http.Error(w, "database", 500)
		return
	}
	defer rows.Close()
	w.Header().Set("Content-Type", "application/xml")
	fmt.Fprint(w, `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`)
	for rows.Next() {
		var id int64
		if rows.Scan(&id) == nil {
			fmt.Fprintf(w, "<url><loc>%s/p/%d</loc></url>", template.HTMLEscapeString(a.Origin), id)
		}
	}
	fmt.Fprint(w, "</urlset>")
}
