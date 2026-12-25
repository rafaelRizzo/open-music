// Escolhas do usuário: o localStorage serve à leitura e um arquivo no disco as mantém.
import { LoadPrefs, SavePrefs } from "@wails/go/app/App"

let pending: ReturnType<typeof setTimeout> | undefined
let due = 0

export const flushPrefs = () => {
    clearTimeout(pending)
    pending = undefined
    SavePrefs({ ...localStorage })
}

export const savePref = (key: string, value: string, delay = 1000) => {
    localStorage.setItem(key, value)
    // uma gravação por janela; quem tem mais pressa adianta a que já estava marcada
    if (pending && due <= Date.now() + delay) return
    clearTimeout(pending)
    due = Date.now() + delay
    pending = setTimeout(flushPrefs, delay)
}

// roda antes do app: o que está no disco vale mais que o localStorage
export const loadPrefs = async () => {
    window.addEventListener("beforeunload", flushPrefs)
    const saved = await LoadPrefs()
    for (const [key, value] of Object.entries(saved)) localStorage.setItem(key, value)
    // primeira vez: o que já estava no localStorage vai para o disco
    if (!Object.keys(saved).length) flushPrefs()
}
