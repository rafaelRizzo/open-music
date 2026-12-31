// Package library é o modelo da biblioteca e suas regras, sem I/O.
package library

import (
	"crypto/rand"
	"encoding/hex"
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
	out := &Library{
		Tracks:    append([]Track{}, l.Tracks...),
		Playlists: append([]Playlist{}, l.Playlists...),
		Offline:   l.Offline,
	}
	for i := range out.Playlists {
		out.Playlists[i].TrackIDs = append([]string{}, out.Playlists[i].TrackIDs...)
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

// Index acha várias faixas sem varrer a lista a cada uma. Vale até a próxima inclusão ou remoção.
func (l *Library) Index() map[string]*Track {
	byID := make(map[string]*Track, len(l.Tracks))
	for i := range l.Tracks {
		byID[l.Tracks[i].ID] = &l.Tracks[i]
	}
	return byID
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
	byID := l.Index()
	for _, id := range ids {
		t := byID[id]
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

// DeleteTrack apaga uma ou várias faixas numa só passada.
func (l *Library) DeleteTrack(ids ...string) error {
	byID, gone := l.Index(), make(map[string]bool, len(ids))
	for _, id := range ids {
		if byID[id] == nil {
			return ErrNoTrack
		}
		gone[id] = true
	}
	l.Tracks = slices.DeleteFunc(l.Tracks, func(t Track) bool { return gone[t.ID] })
	for i := range l.Playlists {
		l.Playlists[i].TrackIDs = slices.DeleteFunc(l.Playlists[i].TrackIDs, func(x string) bool { return gone[x] })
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
	clean, byID, seen := []string{}, l.Index(), map[string]bool{}
	for _, t := range ids {
		if byID[t] != nil && !seen[t] {
			seen[t] = true
			clean = append(clean, t)
		}
	}
	l.Playlists[i].TrackIDs = clean
	return nil
}
