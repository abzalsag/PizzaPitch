package service

import "testing"

func TestSession(t *testing.T) {
	k := Key("test")
	token, e := k.Issue(12, 7)
	if e != nil {
		t.Fatal(e)
	}
	c, e := k.Read(token)
	if e != nil || c.ID != 12 || c.Version != 7 {
		t.Fatal(c, e)
	}
	if _, e = Key("different").Read(token); e == nil {
		t.Fatal("accepted invalid signature")
	}
}
