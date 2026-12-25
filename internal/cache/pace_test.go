package cache

import (
	"bytes"
	"context"
	"io"
	"testing"
	"time"
)

func TestPaced(t *testing.T) {
	p := &paced{ReadSeeker: bytes.NewReader(make([]byte, 300)), ctx: context.Background(), burst: 100, rate: 1000}
	start := time.Now()
	n, err := io.Copy(io.Discard, p)
	if err != nil || n != 300 {
		t.Fatal(n, err)
	}
	// 200 bytes além da rajada a 1000 B/s
	if d := time.Since(start); d < 180*time.Millisecond {
		t.Fatalf("rápido demais: %v", d)
	}
}
