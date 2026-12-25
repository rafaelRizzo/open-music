// Tema atual. O index.html aplica antes de pintar; aqui só trocamos.

import { useSyncExternalStore } from "react"
import { savePref } from "@/lib/prefs"
import { themeMode } from "@/lib/themes"

const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}
const read = () => document.documentElement.dataset.theme ?? "dark"

const setTheme = (id: string) => {
    document.documentElement.dataset.theme = id
    document.documentElement.classList.toggle("dark", themeMode(id) === "dark")
    savePref("theme", id)
    savePref("theme-mode", themeMode(id))
    for (const listener of listeners) listener()
}

export function useTheme() {
    const theme = useSyncExternalStore(subscribe, read)
    return { theme, mode: themeMode(theme), setTheme }
}
