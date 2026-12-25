// Package lyrics busca letras na LRCLIB (adaptado de dynamic-lite).
package lyrics

import (
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode"

	"golang.org/x/text/runes"
	"golang.org/x/text/transform"
	"golang.org/x/text/unicode/norm"
)

// Letra na LRCLIB (gratuita, sem chave). A busca roda no Go pro CSP do frontend continuar sem rede.

var lyricsAPI = "https://lrclib.net/api" // os testes apontam para um servidor local

const (
	// faixas em cache; ao encher, recomeça do zero
	lyricsCacheMax = 40
	// diferença máxima de duração (s) pra contar como a mesma gravação
	durationSlack = 3.0
)

type Lyrics struct {
	TrackName    string   `json:"trackName,omitempty"`
	SyncedLyrics *string  `json:"syncedLyrics"`
	PlainLyrics  *string  `json:"plainLyrics"`
	Duration     *float64 `json:"duration,omitempty"`
}

// uma linha só não é letra: a base tem comentário cadastrado como letra ("Ascending hearing this")
func filled(s *string) bool      { return s != nil && strings.Contains(strings.TrimSpace(*s), "\n") }
func (l Lyrics) hasSynced() bool { return filled(l.SyncedLyrics) }
func (l Lyrics) hasText() bool   { return l.hasSynced() || filled(l.PlainLyrics) }

var (
	lyricsClient = &http.Client{Timeout: 8 * time.Second}
	lyricsMu     sync.Mutex
	lyricsCache  = map[string]*Lyrics{}
)

// getJSON: 404 é "não existe" (found=false); qualquer outra falha é erro (rede fora, serviço instável).
func getJSON(endpoint string, query url.Values, out any) (found bool, err error) {
	req, err := http.NewRequest("GET", endpoint+"?"+query.Encode(), nil)
	if err != nil {
		return false, err
	}
	req.Header.Set("User-Agent", "open-music/0.1")
	res, err := lyricsClient.Do(req)
	if err != nil {
		return false, err
	}
	defer res.Body.Close()
	switch res.StatusCode {
	case http.StatusOK:
		return true, json.NewDecoder(res.Body).Decode(out)
	case http.StatusNotFound:
		return false, nil
	}
	return false, errors.New(res.Status)
}

// enfeites de título do YouTube: "(MAPHRA Vocal Cover)", "[Official Video]"
var titleNoise = regexp.MustCompile(`(?i)\s*[(\[][^()\[\]]*\b(cover|official|video|audio|lyrics?|visuali[sz]er|hd|4k|mv)\b[^()\[\]]*[)\]]`)

// cleanTitle também tira o "Artista - " repetido no começo.
func cleanTitle(title, artist string) string {
	clean := titleNoise.ReplaceAllString(title, "")
	if prefix, rest, ok := strings.Cut(clean, " - "); ok && strings.EqualFold(strings.TrimSpace(prefix), firstArtist(artist)) {
		clean = rest
	}
	if clean = strings.TrimSpace(clean); clean == "" {
		return title
	}
	return clean
}

// fold tira acentos: a busca da LRCLIB não acha "Fuscão", acha "Fuscao".
func fold(s string) string {
	out, _, err := transform.String(transform.Chain(norm.NFD, runes.Remove(runes.In(unicode.Mn)), norm.NFC), s)
	if err != nil {
		return s
	}
	return out
}

// titleVariants: o título inteiro e sem o que vem depois de "|" ou "/".
func titleVariants(title string) []string {
	variants := []string{fold(title)}
	for _, sep := range []string{"|", "/"} {
		last := variants[len(variants)-1]
		if head, _, ok := strings.Cut(last, sep); ok && strings.TrimSpace(head) != "" {
			variants = append(variants, strings.TrimSpace(head))
		}
	}
	return variants
}

// sameDuration filtra para buscas sem artista, que podem trazer outra música.
func sameDuration(hits []Lyrics, duration float64) []Lyrics {
	return slices.DeleteFunc(hits, func(h Lyrics) bool {
		return h.Duration == nil || math.Abs(*h.Duration-duration) > durationSlack
	})
}

// sameName descarta o que a busca por aproximação trouxe com outro título.
func sameName(hits []Lyrics, name string) []Lyrics {
	return slices.DeleteFunc(hits, func(h Lyrics) bool { return !strings.EqualFold(fold(h.TrackName), name) })
}

// closest escolhe, entre as que têm o título, a de duração mais próxima: versão de TV e completa
// têm o mesmo nome. Sincronizada vem antes.
func closest(hits []Lyrics, title string, duration float64) *Lyrics {
	title = strings.ToLower(title)
	gap := func(h *Lyrics) float64 {
		if h.Duration == nil {
			return math.MaxFloat64
		}
		return math.Abs(*h.Duration - duration)
	}
	var best *Lyrics
	for i := range hits {
		h := &hits[i]
		if !h.hasText() || !strings.Contains(strings.ToLower(fold(h.TrackName)), title) {
			continue
		}
		if best == nil || h.hasSynced() && !best.hasSynced() || h.hasSynced() == best.hasSynced() && gap(h) < gap(best) {
			best = h
		}
	}
	return best
}

// firstArtist de "A, B": a LRCLIB casa melhor só com ele.
func firstArtist(artist string) string {
	if i := strings.IndexAny(artist, ",&"); i >= 0 {
		artist = artist[:i]
	}
	return strings.TrimSpace(artist)
}

// bestLyrics: da mesma duração e sincronizada, depois qualquer sincronizada, depois a primeira com texto.
func bestLyrics(hits []Lyrics, duration float64) *Lyrics {
	var synced, first *Lyrics
	for i := range hits {
		h := &hits[i]
		if !h.hasText() {
			continue
		}
		if h.hasSynced() {
			if h.Duration != nil && math.Abs(*h.Duration-duration) <= durationSlack {
				return h
			}
			if synced == nil {
				synced = h
			}
		}
		if first == nil {
			first = h
		}
	}
	if synced != nil {
		return synced
	}
	return first
}

func fetchLyrics(title, artist, album string, duration float64) (*Lyrics, error) {
	var exact Lyrics
	found, err := getJSON(lyricsAPI+"/get", url.Values{
		"track_name": {title}, "artist_name": {artist}, "album_name": {album},
		"duration": {strconv.Itoa(int(math.Round(duration)))},
	}, &exact)
	if err != nil {
		return nil, err
	}
	// casamento exato só com texto simples não serve de cara: pode existir outra gravação sincronizada
	var plain *Lyrics
	if found && exact.hasText() {
		if exact.hasSynced() {
			return &exact, nil
		}
		plain = &exact
	}
	search := func(query url.Values) ([]Lyrics, error) {
		var hits []Lyrics
		_, err := getJSON(lyricsAPI+"/search", query, &hits)
		return hits, err
	}
	var best *Lyrics
	// a base já tem a faixa deste artista: se não há letra nela, a de outro artista seria outra música
	known := found
	for _, name := range titleVariants(title) {
		hits, err := search(url.Values{"track_name": {name}, "artist_name": {fold(firstArtist(artist))}})
		if err != nil {
			return nil, err
		}
		known = known || len(hits) > 0
		if best = bestLyrics(hits, duration); best != nil {
			break
		}
	}
	// o "artista" do vídeo pode ser o anime ou o álbum: a busca livre também olha o álbum
	if best == nil && plain == nil && !known {
		name := titleVariants(title)[len(titleVariants(title))-1]
		hits, err := search(url.Values{"q": {name + " " + fold(firstArtist(artist))}})
		if err != nil {
			return nil, err
		}
		best = closest(hits, name, duration)
	}
	// vídeos com artista errado ou nome trocado ("Bury the Light" no campo de artista):
	// sem artista, só vale o mesmo nome, com mais de uma palavra, na mesma duração.
	// Uma palavra só casa com qualquer coisa: o artista "Takeoff" trazia a letra de outra música.
	for _, name := range []string{fold(artist), fold(title)} {
		if best != nil || plain != nil || known {
			break
		}
		if len(strings.Fields(name)) < 2 {
			continue
		}
		hits, err := search(url.Values{"track_name": {name}})
		if err != nil {
			return nil, err
		}
		best = bestLyrics(sameDuration(sameName(hits, name), duration), duration)
	}
	if best != nil && (best.hasSynced() || plain == nil) {
		return best, nil
	}
	return plain, nil
}

// For busca a letra, com cache em memória.
func For(title, artist, album string, duration float64) (*Lyrics, error) {
	title = cleanTitle(title, artist)
	key := fmt.Sprintf("%s\n%s\n%s\n%.0f", artist, title, album, duration)
	lyricsMu.Lock()
	hit, ok := lyricsCache[key]
	lyricsMu.Unlock()
	if ok {
		return hit, nil
	}
	result, err := fetchLyrics(title, artist, album, duration)
	if err != nil {
		return nil, err
	}
	if result != nil {
		result.Duration, result.TrackName = nil, "" // só servem pra escolher na busca
	}
	lyricsMu.Lock()
	defer lyricsMu.Unlock()
	if len(lyricsCache) >= lyricsCacheMax {
		clear(lyricsCache)
	}
	lyricsCache[key] = result
	return result, nil
}
