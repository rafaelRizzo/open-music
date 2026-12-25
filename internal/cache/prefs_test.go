package cache

import (
	"maps"
	"testing"
)

func TestPrefs(t *testing.T) {
	c := &Cache{dir: t.TempDir()}
	if len(c.Prefs()) != 0 {
		t.Fatal("deveria começar vazio")
	}
	want := map[string]string{"track-view": "grid"}
	if err := c.SavePrefs(want); err != nil || !maps.Equal(c.Prefs(), want) {
		t.Fatal(err, c.Prefs())
	}
}
