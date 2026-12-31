package library

import (
	"slices"
	"testing"
)

func TestLibraryRules(t *testing.T) {
	l := &Library{Tracks: []Track{{ID: "a"}, {ID: "b"}}}
	if err := l.CreatePlaylist("  "); err == nil {
		t.Fatal("nome vazio aceito")
	}
	if err := l.CreatePlaylist("mix"); err != nil {
		t.Fatal(err)
	}
	id := l.Playlists[0].ID
	if err := l.SetPlaylistTracks(id, []string{"b", "zzz", "a", "b"}); err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(l.Playlists[0].TrackIDs, []string{"b", "a"}) {
		t.Fatal(l.Playlists[0].TrackIDs)
	}
	copy := l.Clone()
	if err := copy.DeleteTrack("b", "nada"); err == nil {
		t.Fatal("lote com id desconhecido não pode apagar nada")
	}
	if err := copy.DeleteTrack("b"); err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(copy.Playlists[0].TrackIDs, []string{"a"}) || len(l.Tracks) != 2 {
		t.Fatal("delete vazou para o original ou não limpou a playlist")
	}
}
