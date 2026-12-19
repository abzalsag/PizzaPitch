package service

import (
	"errors"
	"github.com/golang-jwt/jwt/v5"
	"time"
)

type Claims struct {
	ID      int64
	Version int32
	jwt.RegisteredClaims
}
type Key string

func (k Key) Issue(id int64, v int32) (string, error) {
	return jwt.NewWithClaims(jwt.SigningMethodHS256, Claims{id, v, jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(time.Now().Add(12 * time.Hour))}}).SignedString([]byte(k))
}
func (k Key) Read(s string) (Claims, error) {
	var c Claims
	t, e := jwt.ParseWithClaims(s, &c, func(*jwt.Token) (any, error) { return []byte(k), nil }, jwt.WithValidMethods([]string{"HS256"}), jwt.WithExpirationRequired())
	if e != nil || !t.Valid || c.ID < 1 {
		return c, errors.New("invalid token")
	}
	return c, nil
}
