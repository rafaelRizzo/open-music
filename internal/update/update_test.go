package update

import (
	"strings"
	"testing"
)

func TestNewer(t *testing.T) {
	for _, c := range []struct {
		latest, current string
		want            bool
	}{
		{"v0.1.10", "v0.1.9", true},
		{"v1.0.0", "v0.9.9", true},
		{"v0.1.5", "v0.1.5", false},
		{"v0.1.4", "v0.1.5", false},
		{"v0.1.5", "dev", false},
	} {
		if got := Newer(c.latest, c.current); got != c.want {
			t.Errorf("Newer(%q, %q) = %v", c.latest, c.current, got)
		}
	}
}

func TestParse(t *testing.T) {
	rel, err := parse(strings.NewReader(`{"tag_name":"v0.2.0","assets":[
		{"name":"open-music.exe","browser_download_url":"portable","digest":"sha256:aa"},
		{"name":"open-music-amd64-installer.exe","browser_download_url":"setup","digest":"sha256:bb"}]}`))
	if err != nil || rel.Version != "v0.2.0" || rel.url != "setup" || rel.sha256 != "bb" {
		t.Fatal(rel, err)
	}
}
