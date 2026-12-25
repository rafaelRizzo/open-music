// Formato das próximas importações, escolhido nas Configurações.
import { savePref } from "@/lib/prefs"
export type AudioPrefs = { format: "m4a" | "mp3"; quality: "320" | "192" | "128" }

const storageKey = "audio-prefs"
const defaults: AudioPrefs = { format: "m4a", quality: "192" }

export const audioPrefs = (): AudioPrefs => {
    const prefs = { ...defaults, ...JSON.parse(localStorage.getItem(storageKey) ?? "{}") }
    // opção que já existiu e pode estar salva
    return prefs.format === "mp3" ? prefs : { ...prefs, format: "m4a" }
}

export const setAudioPrefs = (prefs: AudioPrefs) => savePref(storageKey, JSON.stringify(prefs))
