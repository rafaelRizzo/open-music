// Package library é o modelo da biblioteca e suas regras, sem I/O.
package library

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"slices"
	"strings"
)

type Track struct {
	ID        string  `json:"id"`
	Title     string  `json:"title"`
	Artist    string  `json:"artist"`
	Album     string  `json:"album"`
	Duration  float64 `json:"duration"`
	Favorite  bool    `json:"favorite"`
	HasCover  bool    `json:"hasCover"`
	Cover     int64   `json:"cover,omitempty"`  // muda quando a capa é trocada: fura o cache da tela
	Format    string  `json:"format,omitempty"` // extensão do áudio; vazio = m4a
	SourceURL string  `json:"sourceUrl"`
	AddedAt   int64   `json:"addedAt"`
	CoverURL  string  `json:"coverUrl,omitempty"` // assinada na saída, nunca gravada
}

// AudioTypes são os formatos aceitos e o tipo com que cada um é servido.
var AudioTypes = map[string]string{"m4a": "audio/mp4", "mp3": "audio/mpeg", "opus": "audio/ogg"}

// Ext é a extensão do arquivo de áudio da faixa.
func (t Track) Ext() string {
	if t.Format == "" {
		return "m4a"
	}
	return t.Format
}

type Playlist struct {
	ID       string   `json:"id"`
	Name     string   `json:"name"`
	TrackIDs []string `json:"trackIds"`
	// Cover marca quando a foto escolhida foi enviada; 0 = usa a capa da primeira faixa
	Cover    int64  `json:"cover,omitempty"`
	CoverURL string `json:"coverUrl,omitempty"` // só na resposta, nunca gravado
}

type Library struct {
	Tracks    []Track    `json:"tracks"`
	Playlists []Playlist `json:"playlists"`
	Offline   bool       `json:"offline,omitempty"` // só na saída: sem S3
}

var (
	ErrNoTrack    = errors.New("música não encontrada")
	ErrNoPlaylist = errors.New("playlist não encontrada")
)

// clone nunca devolve listas nil: o frontend recebe sempre arrays.
func (l *Library) Clone() *Library {
	out := &Library{}
	raw, _ := json.Marshal(l) // só tipos simples: não falha
	_ = json.Unmarshal(raw, out)
	if out.Tracks == nil {
		out.Tracks = []Track{}
	}
	if out.Playlists == nil {
		out.Playlists = []Playlist{}
	}
	return out
}

func (l *Library) Find(id string) *Track {
	for i := range l.Tracks {
		if l.Tracks[i].ID == id {
			return &l.Tracks[i]
		}
	}
	return nil
}

func (l *Library) ToggleFavorite(id string) error {
	t := l.Find(id)
	if t == nil {
		return ErrNoTrack
	}
	t.Favorite = !t.Favorite
	return nil
}

// SetFavorite marca ou desmarca várias faixas de uma vez.
func (l *Library) SetFavorite(ids []string, on bool) error {
	for _, id := range ids {
		t := l.Find(id)
		if t == nil {
			return ErrNoTrack
		}
		t.Favorite = on
	}
	return nil
}

// SetTrackCover registra a capa trocada pelo usuário.
func (l *Library) SetTrackCover(id string, stamp int64) error {
	t := l.Find(id)
	if t == nil {
		return ErrNoTrack
	}
	t.HasCover, t.Cover = true, stamp
	return nil
}

func (l *Library) UpdateTrack(id, title, artist, album string) error {
	t := l.Find(id)
	if t == nil {
		return ErrNoTrack
	}
	if strings.TrimSpace(title) == "" {
		return errors.New("título obrigatório")
	}
	t.Title, t.Artist, t.Album = strings.TrimSpace(title), strings.TrimSpace(artist), strings.TrimSpace(album)
	return nil
}

func (l *Library) DeleteTrack(id string) error {
	if l.Find(id) == nil {
		return ErrNoTrack
	}
	l.Tracks = slices.DeleteFunc(l.Tracks, func(t Track) bool { return t.ID == id })
	for i := range l.Playlists {
		l.Playlists[i].TrackIDs = slices.DeleteFunc(l.Playlists[i].TrackIDs, func(x string) bool { return x == id })
	}
	return nil
}

func (l *Library) CreatePlaylist(name string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return errors.New("nome obrigatório")
	}
	b := make([]byte, 8)
	if _, err := rand.Read(b); err != nil {
		return err
	}
	l.Playlists = append(l.Playlists, Playlist{ID: hex.EncodeToString(b), Name: name, TrackIDs: []string{}})
	return nil
}

func (l *Library) RenamePlaylist(id, name string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return errors.New("nome obrigatório")
	}
	i := slices.IndexFunc(l.Playlists, func(p Playlist) bool { return p.ID == id })
	if i < 0 {
		return ErrNoPlaylist
	}
	l.Playlists[i].Name = name
	return nil
}

// DeletePlaylist não mexe nas faixas.
func (l *Library) DeletePlaylist(id string) error {
	l.Playlists = slices.DeleteFunc(l.Playlists, func(p Playlist) bool { return p.ID == id })
	return nil
}

func (l *Library) SetPlaylistCover(id string, stamp int64) error {
	i := slices.IndexFunc(l.Playlists, func(p Playlist) bool { return p.ID == id })
	if i < 0 {
		return ErrNoPlaylist
	}
	l.Playlists[i].Cover = stamp
	return nil
}

// HasSource diz se o link já foi importado.
func (l *Library) HasSource(url string) bool {
	return url != "" && slices.ContainsFunc(l.Tracks, func(t Track) bool { return t.SourceURL == url })
}

// SetPlaylistTracks descarta ids desconhecidos e repetidos.
func (l *Library) SetPlaylistTracks(id string, ids []string) error {
	i := slices.IndexFunc(l.Playlists, func(p Playlist) bool { return p.ID == id })
	if i < 0 {
		return ErrNoPlaylist
	}
	clean := []string{}
	for _, t := range ids {
		if l.Find(t) != nil && !slices.Contains(clean, t) {
			clean = append(clean, t)
		}
	}
	l.Playlists[i].TrackIDs = clean
	return nil
}
