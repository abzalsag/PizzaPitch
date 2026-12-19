package websocket

import (
	"golang.org/x/net/websocket"
	"sync"
	"time"
)

type Hub struct {
	mu      sync.Mutex
	clients map[chan any]int64
}

func (h *Hub) Send(user int64, msg any) {
	h.mu.Lock()
	defer h.mu.Unlock()
	for ch, id := range h.clients {
		if user == 0 || user == id {
			select {
			case ch <- msg:
			default:
			}
		}
	}
}
func (h *Hub) Listen(c *websocket.Conn, valid func(string) int64) {
	c.MaxPayloadBytes = 4096
	c.SetReadDeadline(time.Now().Add(5 * time.Second))
	var token string
	if websocket.Message.Receive(c, &token) != nil {
		return
	}
	id := valid(token)
	if id == 0 {
		return
	}
	c.SetReadDeadline(time.Time{})
	ch := make(chan any, 16)
	h.mu.Lock()
	if h.clients == nil {
		h.clients = make(map[chan any]int64)
	}
	h.clients[ch] = id
	h.mu.Unlock()
	defer func() { h.mu.Lock(); delete(h.clients, ch); h.mu.Unlock() }()
	done := make(chan struct{})
	go func() {
		defer close(done)
		var msg string
		for websocket.Message.Receive(c, &msg) == nil {
		}
	}()
	tick := time.NewTicker(time.Minute)
	defer tick.Stop()
	if websocket.JSON.Send(c, map[string]string{"type": "ready"}) != nil {
		return
	}
	for {
		select {
		case <-done:
			return
		case <-tick.C:
			if valid(token) != id {
				return
			}
		case msg := <-ch:
			if valid(token) != id {
				return
			}
			c.SetWriteDeadline(time.Now().Add(4 * time.Second))
			if websocket.JSON.Send(c, msg) != nil {
				return
			}
		}
	}
}
