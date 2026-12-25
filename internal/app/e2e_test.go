package app

import (
	"context"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"testing"

	"open-music/internal/cache"
	"open-music/internal/ytdlp"
)

// Como num PC limpo: sem S3, sem ffmpeg nem yt-dlp. Baixa ~150 MB, por isso só quando pedido.
func TestCleanMachine(t *testing.T) {
	if os.Getenv("OPEN_MUSIC_E2E") != "1" {
		t.Skip("defina OPEN_MUSIC_E2E=1")
	}
	// dados do usuário ficam fora do alcance do teste
	for _, name := range []string{"APPDATA", "LOCALAPPDATA", "USERPROFILE", "HOME"} {
		t.Setenv(name, t.TempDir())
	}
	t.Setenv("PATH", filepath.Join(os.Getenv("SystemRoot"), "System32"))

	local, err := cache.New()
	if err != nil {
		t.Fatal(err)
	}
	if err := local.Serve(); err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()
	a := New(local)
	a.ctx = ctx

	bin, err := ytdlp.Ensure(ctx)
	if err != nil {
		t.Fatal(err)
	}
	ok, err := a.importOne(ctx, bin, "https://www.youtube.com/watch?v=jNQXAC9IVRw", t.TempDir(),
		ytdlp.Audio{}, &transfer{}, func(ytdlp.Progress) {})
	if err != nil || !ok {
		t.Fatalf("importação: %v %v", ok, err)
	}
	lib, err := a.Library()
	if err != nil || len(lib.Tracks) != 1 {
		t.Fatalf("biblioteca: %+v %v", lib, err)
	}
	audio, err := a.AudioURL(lib.Tracks[0].ID)
	if err != nil {
		t.Fatal(err)
	}
	for name, url := range map[string]string{"áudio": audio, "capa": lib.Tracks[0].CoverURL} {
		res, err := http.Get(url)
		if err != nil {
			t.Fatal(err)
		}
		n, _ := io.Copy(io.Discard, res.Body)
		res.Body.Close()
		if res.StatusCode != http.StatusOK || n == 0 {
			t.Fatalf("%s: %d, %d bytes", name, res.StatusCode, n)
		}
		t.Logf("%s: %d bytes", name, n)
	}
}
