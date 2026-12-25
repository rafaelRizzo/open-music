//go:build !windows

package ytdlp

import (
	"os/exec"
	"runtime"
	"time"
)

var ytDlpAsset = map[string]string{"darwin": "yt-dlp_macos", "linux": "yt-dlp_linux"}[runtime.GOOS]

// fora do Windows só há o arquivo único
const ytDlpZip = ""

// fora do Windows o ffmpeg vem do sistema
const ffmpegZip = ""

func hideWindow(*exec.Cmd) {}

func killTree(cmd *exec.Cmd) { cmd.WaitDelay = 5 * time.Second }
