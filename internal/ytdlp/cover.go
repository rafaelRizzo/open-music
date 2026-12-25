// Capa quadrada e leve, sem as faixas pretas que algumas miniaturas trazem.
package ytdlp

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"regexp"
	"strconv"
)

var (
	sizeRe = regexp.MustCompile(`Video: .*?, (\d+)x(\d+)`)
	cropRe = regexp.MustCompile(`crop=(\d+):(\d+):(\d+):(\d+)`)
)

// ShrinkCover corta as bordas pretas e recorta um quadrado de até 512 px no próprio arquivo.
func ShrinkCover(ctx context.Context, path string) error {
	small := path + ".small.jpg"
	filter := "crop='min(iw,ih)':'min(iw,ih)',scale='min(512,iw)':-1"
	if bars := detectBars(ctx, path); bars != "" {
		filter = bars + "," + filter
	}
	cmd := exec.CommandContext(ctx, "ffmpeg", "-y", "-loglevel", "error", "-i", path, "-vf", filter, "-q:v", "4", small)
	hideWindow(cmd)
	if err := cmd.Run(); err != nil {
		_ = os.Remove(small)
		return err
	}
	return os.Rename(small, path)
}

// detectBars devolve o filtro que tira as faixas pretas, ou "" se não houver.
func detectBars(ctx context.Context, path string) string {
	cmd := exec.CommandContext(ctx, "ffmpeg", "-hide_banner", "-loop", "1", "-i", path,
		"-frames:v", "3", "-vf", "cropdetect=limit=24:round=2:reset=0", "-f", "null", "-")
	hideWindow(cmd)
	out, err := cmd.CombinedOutput()
	size := sizeRe.FindSubmatch(out)
	crops := cropRe.FindAllSubmatch(out, -1)
	if err != nil || size == nil || crops == nil {
		return ""
	}
	n := func(b []byte) int { v, _ := strconv.Atoi(string(b)); return v }
	c := crops[len(crops)-1]
	return barsFilter(n(size[1]), n(size[2]), n(c[1]), n(c[2]), n(c[3]), n(c[4]))
}

// barsFilter só aceita corte igual dos dois lados: fundo escuro de um lado só é parte da arte.
func barsFilter(iw, ih, w, h, x, y int) string {
	trim := func(full, size, start int) (int, int) {
		end := full - size - start
		if start < 4 || size < full/2 || max(start-end, end-start) > 4 {
			return full, 0
		}
		return size, start
	}
	w, x = trim(iw, w, x)
	h, y = trim(ih, h, y)
	if w == iw && h == ih {
		return ""
	}
	return fmt.Sprintf("crop=%d:%d:%d:%d", w, h, x, y)
}
