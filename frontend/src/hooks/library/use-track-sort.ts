// Ordenação escolhida, lembrada entre telas e aberturas do app.

import { useState } from "react"
import { savePref } from "@/lib/prefs"
import { nextSort, type Sort, type SortKey } from "@/lib/sort"

const storageKey = "track-sort"

const read = (): Sort => {
    try {
        return JSON.parse(localStorage.getItem(storageKey) ?? "null")
    } catch {
        return null
    }
}

export function useTrackSort() {
    const [sort, setSort] = useState(read)
    const save = (next: Sort) => {
        savePref(storageKey, JSON.stringify(next))
        setSort(next)
    }
    return { sort, toggleSort: (key: SortKey) => save(nextSort(sort, key)), clearSort: () => save(null) }
}
