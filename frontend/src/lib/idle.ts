// Marca o <html> enquanto a janela está minimizada ou na bandeja, para o CSS parar o que ninguém vê.
import { EventsOn, WindowIsMinimised } from "@wails/runtime/runtime"

export const watchMinimised = () => {
    EventsOn("window:tray", (on: boolean) => document.documentElement.toggleAttribute("data-tray", on))
    const sync = async () => {
        const hidden = document.hidden || (await WindowIsMinimised())
        document.documentElement.toggleAttribute("data-minimised", hidden)
    }
    // o Wails não avisa que minimizou nem esconde o webview: a perda de foco é o sinal
    window.addEventListener("blur", () => setTimeout(sync, 300))
    window.addEventListener("focus", sync)
    document.addEventListener("visibilitychange", sync)
}
