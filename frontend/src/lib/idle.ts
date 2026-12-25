// Marca o <html> enquanto a janela está minimizada, para o CSS parar o que anima sem ninguém ver.
import { WindowIsMinimised } from "@wails/runtime/runtime"

export const watchMinimised = () => {
    const sync = async () => {
        const hidden = document.hidden || (await WindowIsMinimised())
        document.documentElement.toggleAttribute("data-minimised", hidden)
    }
    // o Wails não avisa que minimizou nem esconde o webview: a perda de foco é o sinal
    window.addEventListener("blur", () => setTimeout(sync, 300))
    window.addEventListener("focus", sync)
    document.addEventListener("visibilitychange", sync)
}
