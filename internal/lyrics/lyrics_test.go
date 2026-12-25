package lyrics

import "testing"

func TestCleanTitle(t *testing.T) {
	for in, want := range map[string]string{
		"Doomed (MAPHRA Vocal Cover)":                    "Doomed",
		"Bring Me The Horizon - Doomed [Official Video]": "Doomed",
		"Numb (Live)":      "Numb (Live)",
		"(Official Audio)": "(Official Audio)",
	} {
		if got := cleanTitle(in, "Bring Me The Horizon"); got != want {
			t.Errorf("cleanTitle(%q) = %q, quero %q", in, got, want)
		}
	}
}
