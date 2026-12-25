package ytdlp

import (
	"slices"
	"testing"
)

func TestListArgs(t *testing.T) {
	const mix = "https://www.youtube.com/watch?v=a&list=RDa&start_radio=1"
	for _, c := range []struct {
		link  string
		whole bool
		want  []string
	}{
		{mix, false, []string{"--no-playlist", "--playlist-end", "50"}},
		{mix, true, []string{"--yes-playlist", "--playlist-end", "50"}},
		{"https://www.youtube.com/watch?v=a&list=PLx", true, []string{"--yes-playlist"}},
		{"https://youtu.be/a", false, []string{"--no-playlist"}},
	} {
		if got := listArgs(c.link, c.whole); !slices.Equal(got, c.want) {
			t.Errorf("%s %v: %v", c.link, c.whole, got)
		}
	}
}
