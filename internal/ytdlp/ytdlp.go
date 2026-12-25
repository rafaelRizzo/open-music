// Package ytdlp instala e roda o yt-dlp.
package ytdlp

import (
	"bufio"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

// Progress é o andamento enviado à tela.
type Progress struct {
	Percent float64 `json:"percent"`
	Item    int     `json:"item"`
	Total   int     `json:"total"`
	Stage   string  `json:"stage"` // prepare | download | convert | upload | batch
	Bytes   float64 `json:"-"`     // já baixados desta faixa
	Title   string  `json:"-"`     // conhecido quando o download começa
}

// Info é o recorte do info.json usado na biblioteca.
type Info struct {
	ID         string   `json:"id"`
	Extractor  string   `json:"extractor"`
	Title      string   `json:"title"`
	Track      string   `json:"track"`
	Artist     string   `json:"artist"`
	Artists    []string `json:"artists"`
	Uploader   string   `json:"uploader"`
	Album      string   `json:"album"`
	Duration   float64  `json:"duration"`
	WebpageURL string   `json:"webpage_url"`
}

var (
	noiseRe = regexp.MustCompile(`(?i)\s*[\(\[][^\)\]]*(official|oficial|video|vídeo|audio|áudio|lyric|letra|visualizer|clipe)[^\)\]]*[\)\]]`)
	itemRe  = regexp.MustCompile(`^\[download\] Downloading item (\d+) of (\d+)`)
)

// Meta usa os campos de música do yt-dlp; sem eles, deduz de "Artista - Título".
func (v Info) Meta() (title, artist, album string) {
	title, album = v.Track, v.Album
	artist = v.Artist
	if len(v.Artists) > 0 {
		artist = strings.Join(v.Artists, ", ")
	}
	if title == "" {
		title = strings.TrimSpace(noiseRe.ReplaceAllString(v.Title, ""))
		if a, t, ok := strings.Cut(title, " - "); ok && artist == "" {
			artist, title = strings.TrimSpace(a), strings.TrimSpace(t)
		}
	}
	if artist == "" {
		artist = strings.TrimSuffix(v.Uploader, " - Topic")
	}
	if title == "" {
		title = v.Title
	}
	return title, artist, album
}

// Download baixa m4a, capa e info.json de cada faixa do link em dir.
// um mix do YouTube (list=RD...) não tem fim
const mixLimit = "50"

// listArgs decide o que fazer com o link de um vídeo que está dentro de uma lista.
func listArgs(link string, wholeList bool) []string {
	args := []string{"--no-playlist"}
	if wholeList {
		args = []string{"--yes-playlist"}
	}
	if u, err := url.Parse(link); err == nil && strings.HasPrefix(u.Query().Get("list"), "RD") {
		args = append(args, "--playlist-end", mixLimit)
	}
	return args
}

// command monta o yt-dlp sem janela, em UTF-8 e com o runtime JS.
func command(ctx context.Context, bin, link string, args []string) *exec.Cmd {
	// o YouTube exige um runtime JS; o padrão do yt-dlp é só o deno
	if _, err := exec.LookPath("node"); err == nil {
		args = append(args, "--js-runtimes", "node")
	}
	// o yt-dlp.exe ignora PYTHONIOENCODING: sem isto os títulos saem na codepage do Windows
	args = append(args, "--encoding", "utf-8")
	cmd := exec.CommandContext(ctx, bin, append(args, "--", link)...)
	cmd.Env = append(os.Environ(), "PYTHONIOENCODING=utf-8")
	hideWindow(cmd)
	killTree(cmd)
	return cmd
}

// failure devolve a última linha ERROR do yt-dlp, que diz mais que o código de saída.
func failure(err error, stderr string) error {
	for _, l := range slices.Backward(strings.Split(stderr, "\n")) {
		if msg, ok := strings.CutPrefix(strings.TrimSpace(l), "ERROR:"); ok {
			return errors.New(strings.TrimSpace(msg))
		}
	}
	return fmt.Errorf("yt-dlp: %w", err)
}

// parseProgress lê `45.2%|1048576|"Título"`; os bytes podem vir "NA".
// O título vem em JSON (%(info.title)j): o progresso ignora --encoding e sai na codepage do Windows.
func parseProgress(line string) (percent, bytes float64, title string, ok bool) {
	// o título vem por último: pode ter "|"
	pct, rest, _ := strings.Cut(line, "|")
	done, quoted, _ := strings.Cut(rest, "|")
	_ = json.Unmarshal([]byte(quoted), &title) // "NA" sem título: fica vazio
	percent, err := strconv.ParseFloat(strings.Trim(pct, " %"), 64)
	bytes, _ = strconv.ParseFloat(strings.TrimSpace(done), 64)
	return percent, bytes, title, err == nil
}

// Audio é o formato pedido nas Configurações; o valor zero é o m4a original.
type Audio struct{ Format, Quality string }

// Ext é a extensão do arquivo que o yt-dlp vai gerar. Vem da tela: só aceita o conhecido.
func (a Audio) Ext() string {
	if a.Format == "mp3" || a.Format == "opus" {
		return a.Format
	}
	return "m4a"
}

// args escolhe a fonte que dispensa reconverter; só o mp3 sempre reconverte.
func (a Audio) args() []string {
	source := map[string]string{"m4a": "ba[ext=m4a]/ba/b", "opus": "ba[acodec=opus]/ba/b", "mp3": "ba/b"}[a.Ext()]
	args := []string{"-f", source, "-x", "--audio-format", a.Ext()}
	if a.Ext() == "mp3" {
		quality := "192K"
		if a.Quality == "320" || a.Quality == "128" {
			quality = a.Quality + "K"
		}
		args = append(args, "--audio-quality", quality)
	}
	return args
}

var videoID = regexp.MustCompile(`^[\w-]{11}$`)

// VideoURL devolve o endereço canônico de um link de vídeo do YouTube (o webpage_url do yt-dlp).
// Com ele, um vídeo só dispensa a listagem, que custa uma leitura inteira do YouTube.
func VideoURL(link string) (string, bool) {
	u, err := url.Parse(link)
	if err != nil {
		return "", false
	}
	var id string
	switch strings.TrimPrefix(u.Hostname(), "www.") {
	case "youtu.be":
		id = strings.Trim(u.Path, "/")
	case "youtube.com", "m.youtube.com", "music.youtube.com":
		if short, ok := strings.CutPrefix(u.Path, "/shorts/"); ok {
			id = strings.Trim(short, "/")
		} else if u.Path == "/watch" {
			id = u.Query().Get("v")
		}
	}
	if !videoID.MatchString(id) {
		return "", false
	}
	return "https://www.youtube.com/watch?v=" + id, true
}

// Entry é um vídeo do link.
type Entry struct{ URL, Title string }

// List devolve os vídeos que o link traz, sem baixar nada.
func List(ctx context.Context, bin, link string, wholeList bool) ([]Entry, error) {
	args := []string{"--flat-playlist", "--print", "%(webpage_url,url)s\t%(title)s", "--ignore-errors", "--no-warnings"}
	cmd := command(ctx, bin, link, append(args, listArgs(link, wholeList)...))
	var out, stderr strings.Builder
	cmd.Stdout, cmd.Stderr = &out, &stderr
	err := cmd.Run()
	if err != nil {
		err = failure(err, stderr.String())
	}
	return parseEntries(out.String()), err
}

// parseEntries lê "url<tab>título" e descarta repetidas.
func parseEntries(text string) []Entry {
	var entries []Entry
	for line := range strings.Lines(text) {
		url, title, _ := strings.Cut(strings.TrimSpace(line), "\t")
		if url == "" || slices.ContainsFunc(entries, func(e Entry) bool { return e.URL == url }) {
			continue
		}
		entries = append(entries, Entry{url, title})
	}
	return entries
}

// fastClient dispensa a espera de 5 s que o YouTube impõe aos clientes padrão.
const fastClient = "youtube:player_client=visionos"

// Download tenta o cliente rápido; se ele não servir para o vídeo, repete com o padrão do yt-dlp.
func Download(ctx context.Context, bin, link, dir string, wholeList bool, audio Audio, progress func(Progress)) error {
	err := download(ctx, bin, link, dir, wholeList, audio, progress, "--extractor-args", fastClient)
	if err == nil || ctx.Err() != nil || Blocked(err) {
		return err
	}
	log.Printf("yt-dlp rápido falhou, tentando o padrão: %v", err)
	return download(ctx, bin, link, dir, wholeList, audio, progress)
}

func download(ctx context.Context, bin, link, dir string, wholeList bool, audio Audio, progress func(Progress), extra ...string) error {
	args := []string{
		"--write-info-json", "--no-write-playlist-metafiles",
		"--write-thumbnail", "--convert-thumbnails", "jpg",
		"--ignore-errors", "--no-warnings", "--newline", "--progress",
		"--match-filters", "!is_live",
		"--progress-template", "download:OM|%(progress._percent_str)s|%(progress.downloaded_bytes)s|%(info.title)j",
		"-o", filepath.Join(dir, "%(extractor)s-%(id)s.%(ext)s"),
	}
	args = append(append(args, audio.args()...), listArgs(link, wholeList)...)
	args = append(args, extra...)
	cmd := command(ctx, bin, link, args)
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		return err
	}
	var stderr strings.Builder
	cmd.Stderr = &stderr
	if err := cmd.Start(); err != nil {
		return err
	}
	state := Progress{Stage: "download", Item: 1, Total: 1}
	lines := bufio.NewScanner(stdout)
	lines.Buffer(make([]byte, 64*1024), 1<<20)
	for lines.Scan() {
		line := lines.Text()
		if pct, ok := strings.CutPrefix(line, "OM|"); ok {
			if n, bytes, title, ok := parseProgress(pct); ok {
				state.Title = title
				state.Stage, state.Percent, state.Bytes = "download", n, bytes
				progress(state)
			}
		} else if m := itemRe.FindStringSubmatch(line); m != nil {
			state.Item, _ = strconv.Atoi(m[1])
			state.Total, _ = strconv.Atoi(m[2])
		} else if strings.HasPrefix(line, "[ExtractAudio]") {
			state.Stage = "convert"
			progress(state)
		}
	}
	// drena se o scanner parou numa linha longa demais, senão o Wait trava
	_, _ = io.Copy(io.Discard, stdout)
	if err := cmd.Wait(); err != nil {
		return failure(err, stderr.String())
	}
	return nil
}
