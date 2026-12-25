package ytdlp

import (
	"slices"
	"testing"
)

func TestParseProgress(t *testing.T) {
	if p, s, title, ok := parseProgress(` 45.2%|1048576.5|"\u2018A\u2019 | B"`); !ok || p != 45.2 || s != 1048576.5 || title != "‘A’ | B" {
		t.Fatal(p, s, title, ok)
	}
	if p, s, _, ok := parseProgress("100%|NA"); !ok || p != 100 || s != 0 {
		t.Fatal(p, s, ok)
	}
	if _, _, _, ok := parseProgress("lixo"); ok {
		t.Fatal("aceitou lixo")
	}
}

func TestParseEntries(t *testing.T) {
	got := parseEntries("u1\tUm\r\nu2\tDois\nu1\tUm\n\n")
	if !slices.Equal(got, []Entry{{"u1", "Um"}, {"u2", "Dois"}}) {
		t.Fatal(got)
	}
}

func TestVideoURL(t *testing.T) {
	const want = "https://www.youtube.com/watch?v=ZQjW1LDWJG4"
	for _, link := range []string{
		"https://www.youtube.com/watch?v=ZQjW1LDWJG4&list=PLUZVZVTjyYAk&index=2",
		"https://youtu.be/ZQjW1LDWJG4?t=3",
		"https://music.youtube.com/watch?v=ZQjW1LDWJG4",
		"https://www.youtube.com/shorts/ZQjW1LDWJG4",
	} {
		if got, ok := VideoURL(link); !ok || got != want {
			t.Fatal(link, got, ok)
		}
	}
	for _, link := range []string{"https://notyoutube.com/watch?v=ZQjW1LDWJG4", "https://www.youtube.com/playlist?list=PL1", "https://soundcloud.com/a/b"} {
		if got, ok := VideoURL(link); ok {
			t.Fatal(link, got)
		}
	}
}
