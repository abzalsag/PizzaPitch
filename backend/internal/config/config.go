package config

import (
	"log"
	"os"
	"strings"
)

type Config struct{ DB, Redis, AI, Origin, Secret, Address string }

func env(key, fallback string) string {
	if s := os.Getenv(key); s != "" {
		return s
	}
	return fallback
}
func Load() Config {
	c := Config{os.Getenv("DATABASE_URL"), os.Getenv("REDIS_ADDR"), strings.TrimRight(env("AI_URL", "http://127.0.0.1:8000"), "/"), env("FRONTEND_ORIGIN", "http://localhost:5173"), os.Getenv("JWT_SECRET"), env("ADDR", ":8080")}
	if len(c.Secret) < 32 || c.DB == "" {
		log.Fatal("set DATABASE_URL and JWT_SECRET (32+ bytes)")
	}
	return c
}
