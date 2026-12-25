// Tabela ou grade, lembrado entre aberturas.

import { useState } from "react"
import { savePref } from "@/lib/prefs"

export type TrackView = "table" | "grid"

const storageKey = "track-view"

export function useTrackView() {
    const [view, setView] = useState<TrackView>(() => (localStorage.getItem(storageKey) === "grid" ? "grid" : "table"))
    const changeView = (next: TrackView) => {
        savePref(storageKey, next)
        setView(next)
    }
    return { view, changeView }
}
