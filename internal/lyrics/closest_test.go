package lyrics

import "testing"

func TestClosest(t *testing.T) {
	text := "[00:01.00]a\n[00:02.00]b"
	hit := func(name string, seconds float64) Lyrics {
		return Lyrics{TrackName: name, Duration: &seconds, SyncedLyrics: &text}
	}
	hits := []Lyrics{hit("Outra", 100), hit("『INERTIA』", 200), hit("INERTIA (TV Size)", 93)}
	if got := closest(hits, "INERTIA", 100); got == nil || got.TrackName != "INERTIA (TV Size)" {
		t.Fatal(got)
	}
	if got := closest(hits[:1], "INERTIA", 100); got != nil {
		t.Fatal("aceitou outra música", got.TrackName)
	}
}
