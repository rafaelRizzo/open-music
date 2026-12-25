package library

import (
	"strings"
	"testing"
)

func TestFileName(t *testing.T) {
	for in, want := range map[string]string{
		`AC/DC - Back: "In" Black?`: "ACDC - Back In Black",
		`..\..\fora`:                "fora",
		"  .  ":                     "sem nome",
		"con":                       "_con",
		"COM1.x":                    "_COM1.x",
		"Coração":                   "Coração",
		strings.Repeat("é", 200):    strings.Repeat("é", maxName),
	} {
		if got := FileName(in); got != want {
			t.Errorf("FileName(%q) = %q, queria %q", in, got, want)
		}
	}
}
