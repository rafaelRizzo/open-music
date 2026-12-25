// Ajuste de sincronia da letra, em segundos, por faixa.

import { useState } from "react"
import { savePref } from "@/lib/prefs"

// shortcut: fica só neste computador; levar para a biblioteca no S3 se usar em vários
export function useLyricsOffset(trackId: string) {
    const key = `lyrics-offset:${trackId}`
    const [offset, setOffset] = useState(() => Number(localStorage.getItem(key)) || 0)

    const save = (seconds: number) => {
        const rounded = Math.round(seconds * 10) / 10
        savePref(key, String(rounded))
        setOffset(rounded)
    }

    return [offset, save] as const
}
