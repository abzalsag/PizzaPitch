package main

import (
	"context"
	"log"
	"net/http"
	"pizzapitch/internal/config"
	"pizzapitch/internal/handler"
	"pizzapitch/internal/repository"
	"time"
)

func main() {
	c := config.Load()
	s, e := repository.Open(context.Background(), c.DB)
	if e != nil {
		log.Fatal(e)
	}
	defer s.Pool.Close()
	server := http.Server{Addr: c.Address, Handler: handler.New(c, s), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, IdleTimeout: 60 * time.Second}
	log.Fatal(server.ListenAndServe())
}
