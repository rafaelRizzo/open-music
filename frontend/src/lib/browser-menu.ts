// Menu do navegador no botão direito: desligado por padrão, só os campos de texto mantêm (colar).
import { savePref } from "@/lib/prefs"

const storageKey = "browser-menu"

export const browserMenuEnabled = () => localStorage.getItem(storageKey) === "on"

export const setBrowserMenu = (on: boolean) => {
    savePref(storageKey, on ? "on" : "off")
    apply()
}

// no .exe o Wails esconde o menu fora dos campos, a não ser que esta propriedade peça
const apply = () => document.body.style.setProperty("--default-contextmenu", browserMenuEnabled() ? "show" : "auto")

export const initBrowserMenu = () => {
    apply()
    // no `wails dev` o Wails sempre mostra: o bloqueio aqui vale para os dois
    document.addEventListener("contextmenu", (e) => {
        if (!browserMenuEnabled() && !(e.target as Element).closest("input, textarea")) e.preventDefault()
    })
}
