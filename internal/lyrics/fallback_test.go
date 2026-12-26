package lyrics

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

// sem artista, a busca só aceita o mesmo nome composto: uma palavra trazia letra de outra música
func TestFallbackWithoutArtist(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query()
		if r.URL.Path != "/search" || q.Get("artist_name") != "" || q.Get("q") != "" {
			http.NotFound(w, r)
			return
		}
		// a LRCLIB devolve tudo que se parece com o nome
		_, _ = w.Write([]byte(`[{"trackName":"Takeoff","duration":150,"plainLyrics":"outra\nletra"},
			{"trackName":"Bury the Light","duration":150,"plainLyrics":"certa\nletra"}]`))
	}))
	defer srv.Close()
	old := lyricsAPI
	lyricsAPI = srv.URL
	defer func() { lyricsAPI = old }()

	if got, err := fetchLyrics("Psychic 恋人", "Takeoff", "", 150); err != nil || got != nil {
		t.Fatalf("aceitou letra de outra música: %v %v", got, err)
	}
	got, err := fetchLyrics("Devil May Cry 5", "Bury the Light", "", 150)
	if err != nil || got == nil || *got.PlainLyrics != "certa\nletra" {
		t.Fatalf("perdeu o nome trocado: %v %v", got, err)
	}
}

// comentário de uma linha cadastrado como letra não é mostrado
func TestOneLineIsNotLyrics(t *testing.T) {
	junk, real := "Ascending hearing this", "um\ndois"
	if (Lyrics{PlainLyrics: &junk}).hasText() || !(Lyrics{PlainLyrics: &real}).hasText() {
		t.Fatal("filtro de uma linha errado")
	}
}

// faixa do artista sem letra na base não pega a de outro artista com o mesmo nome
func TestKnownTrackWithoutLyrics(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch q := r.URL.Query(); {
		case r.URL.Path != "/search":
			http.NotFound(w, r)
		case q.Get("artist_name") != "":
			_, _ = w.Write([]byte(`[{"trackName":"All For Nothing","duration":208,"plainLyrics":"comentario"}]`))
		default:
			_, _ = w.Write([]byte(`[{"trackName":"All For Nothing","duration":208,"plainLyrics":"outra\nletra"}]`))
		}
	}))
	defer srv.Close()
	old := lyricsAPI
	lyricsAPI = srv.URL
	defer func() { lyricsAPI = old }()

	if got, err := fetchLyrics("All For Nothing", "Zachariehs", "", 208); err != nil || got != nil {
		t.Fatalf("aceitou letra de outro artista: %v %v", got, err)
	}
}
