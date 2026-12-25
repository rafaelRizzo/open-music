package ytdlp

import (
	"slices"
	"testing"
)

func TestAudioArgs(t *testing.T) {
	for _, c := range []struct {
		audio Audio
		ext   string
		last  string
	}{
		{Audio{}, "m4a", "m4a"},
		{Audio{Format: "wav; rm"}, "m4a", "m4a"},
		{Audio{Format: "opus", Quality: "320"}, "opus", "opus"},
		{Audio{Format: "mp3", Quality: "320"}, "mp3", "320K"},
		{Audio{Format: "mp3", Quality: "9999"}, "mp3", "192K"},
	} {
		args := c.audio.args()
		if c.audio.Ext() != c.ext || args[len(args)-1] != c.last || !slices.Contains(args, "-x") {
			t.Errorf("%+v: %v", c.audio, args)
		}
	}
}
