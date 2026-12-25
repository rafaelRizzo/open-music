package ytdlp

import (
	"os/exec"
	"strconv"
	"syscall"
	"time"
)

const (
	ytDlpAsset = "yt-dlp.exe"
	ytDlpZip   = "yt-dlp_win.zip"
	ffmpegZip  = "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip"
)

// hideWindow evita o console piscando ao chamar o yt-dlp.
func hideWindow(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
}

// killTree faz o cancelamento levar os filhos junto: o yt-dlp.exe abre outro processo, além do ffmpeg,
// e eles continuariam baixando.
func killTree(cmd *exec.Cmd) {
	cmd.Cancel = func() error {
		kill := exec.Command("taskkill", "/T", "/F", "/PID", strconv.Itoa(cmd.Process.Pid))
		hideWindow(kill)
		return kill.Run()
	}
	// se algum neto escapar segurando a saída, não esperar por ele
	cmd.WaitDelay = 5 * time.Second
}
