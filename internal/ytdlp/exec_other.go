//go:build !windows

package ytdlp

import (
	"os"
	"os/exec"
	"runtime"
	"syscall"
	"time"
)

// app aberto pelo Finder não herda o PATH do shell: sem isto o que o Homebrew instalou
// (ffmpeg, node, yt-dlp) não aparece
func init() {
	if runtime.GOOS == "darwin" {
		_ = os.Setenv("PATH", os.Getenv("PATH")+":/opt/homebrew/bin:/usr/local/bin") // só falha com nome inválido
	}
}

var ytDlpAsset = map[string]string{"darwin": "yt-dlp_macos", "linux": "yt-dlp_linux"}[runtime.GOOS]

// fora do Windows só o arquivo único
// shortcut: o yt-dlp_macos se descompacta a cada chamada; o zip tem links que o unzip não recria
const ytDlpZip = ""

// fora do Windows o ffmpeg vem do sistema
const ffmpegZip = ""

func hideWindow(*exec.Cmd) {}

// killTree faz o cancelamento levar os filhos junto: o yt-dlp abre outro processo, além do ffmpeg.
func killTree(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	cmd.Cancel = func() error { return syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL) }
	cmd.WaitDelay = 5 * time.Second
}
