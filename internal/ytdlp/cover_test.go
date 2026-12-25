package ytdlp

import (
	"context"
	"image"
	_ "image/jpeg"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

func TestBarsFilter(t *testing.T) {
	cases := []struct {
		name       string
		w, h, x, y int
		want       string
	}{
		{"faixas em cima e embaixo", 512, 388, 0, 62, "crop=512:388:0:62"},
		{"sem faixas", 512, 512, 0, 0, ""},
		{"escuro só em cima", 512, 412, 0, 100, ""},
		{"arte pequena em fundo preto", 100, 100, 206, 206, ""},
	}
	for _, c := range cases {
		if got := barsFilter(512, 512, c.w, c.h, c.x, c.y); got != c.want {
			t.Errorf("%s: got %q", c.name, got)
		}
	}
}

func TestShrinkCover(t *testing.T) {
	if _, err := exec.LookPath("ffmpeg"); err != nil {
		t.Skip("sem ffmpeg")
	}
	path := filepath.Join(t.TempDir(), "c.jpg")
	// 1280x720 com 92 px de preto em cima e embaixo
	err := exec.Command("ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "color=white:s=1280x536",
		"-vf", "pad=1280:720:0:92:black", "-frames:v", "1", path).Run()
	if err != nil {
		t.Fatal(err)
	}
	if err := ShrinkCover(context.Background(), path); err != nil {
		t.Fatal(err)
	}
	f, err := os.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	img, _, err := image.Decode(f)
	if err != nil {
		t.Fatal(err)
	}
	b := img.Bounds()
	if b.Dx() != 512 || b.Dy() != 512 {
		t.Fatalf("tamanho %v", b)
	}
	if r, _, _, _ := img.At(256, 2).RGBA(); r>>8 < 200 {
		t.Fatalf("sobrou faixa preta: %d", r>>8)
	}
}
