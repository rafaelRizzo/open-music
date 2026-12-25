package ytdlp

import (
	"testing"
)

func TestTrackMeta(t *testing.T) {
	cases := []struct {
		in            Info
		title, artist string
	}{
		{Info{Title: "Legião Urbana - Tempo Perdido (Clipe Oficial)", Uploader: "x"}, "Tempo Perdido", "Legião Urbana"},
		{Info{Title: "x", Track: "Song", Artists: []string{"A", "B"}}, "Song", "A, B"},
		{Info{Title: "Só Título [Official Video]", Uploader: "Banda - Topic"}, "Só Título", "Banda"},
	}
	for _, c := range cases {
		if title, artist, _ := c.in.Meta(); title != c.title || artist != c.artist {
			t.Errorf("%q: got %q / %q", c.in.Title, title, artist)
		}
	}
}
