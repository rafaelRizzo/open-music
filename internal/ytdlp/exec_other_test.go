//go:build !windows

package ytdlp

import (
	"context"
	"io"
	"os/exec"
	"testing"
	"time"
)

// o neto (sleep) herda a saída: sem matar o grupo, o Wait esperaria o WaitDelay
func TestKillTree(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 700*time.Millisecond)
	defer cancel()
	cmd := exec.CommandContext(ctx, "sh", "-c", "sleep 30 & wait")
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
