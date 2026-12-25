// Ordenação da lista de faixas pelas colunas do cabeçalho.
import type { Track } from "@/hooks/library/use-library"

export type SortKey = "title" | "album" | "addedAt" | "duration"
export type Sort = { key: SortKey; desc: boolean } | null

const collator = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" })

// data começa pela mais nova; o resto, crescente
const startsDesc = (key: SortKey) => key === "addedAt"

// clique na coluna: ordena, inverte e volta à ordem original
export const nextSort = (sort: Sort, key: SortKey): Sort => {
    if (sort?.key !== key) return { key, desc: startsDesc(key) }
    return sort.desc === startsDesc(key) ? { key, desc: !sort.desc } : null
}

export const sortTracks = (tracks: Track[], sort: Sort) => {
    if (!sort) return tracks
    const { key } = sort
    const sign = sort.desc ? -1 : 1
    return tracks.toSorted((a, b) => {
        if (key === "title" || key === "album") {
            // sem álbum vai para o fim nas duas direções
            if (!a[key] || !b[key]) return Number(!a[key]) - Number(!b[key])
            return sign * collator.compare(a[key], b[key])
        }
        return sign * (a[key] - b[key])
    })
}
