package ytdlp

import (
	"context"
	"io"
	"os/exec"
	"testing"
	"time"
)

// o neto (ping) herda a saída: sem matar a árvore, o Wait esperaria os 30 s dele
func TestKillTree(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 700*time.Millisecond)
	defer cancel()
	cmd := exec.CommandContext(ctx, "cmd", "/c", "ping -n 30 127.0.0.1")
	cmd.Stdout = io.Discard
	hideWindow(cmd)
	killTree(cmd)
	start := time.Now()
	if err := cmd.Run(); err == nil {
		t.Fatal("deveria ter sido cancelado")
	}
	if d := time.Since(start); d > 4*time.Second {
		t.Fatalf("o filho sobreviveu: %v", d)
	}
}
