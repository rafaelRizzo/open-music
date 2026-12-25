package ytdlp

import (
	"errors"
	"testing"
)

func TestBlocked(t *testing.T) {
	if !Blocked(errors.New("[youtube] x: Sign in to confirm you’re not a bot.")) || !Blocked(errors.New("HTTP Error 429: Too Many Requests")) {
		t.Fatal("não reconheceu o bloqueio")
	}
	if Blocked(nil) || Blocked(errors.New("Video unavailable")) {
		t.Fatal("falso positivo")
	}
}
