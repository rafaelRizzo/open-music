// Músicas ouvidas há pouco: a mais nova primeiro, sem repetir.
export const recentKey = "recent"

export const pushRecent = (list: readonly string[], id: string, max = 50) =>
    [id, ...list.filter((x) => x !== id)].slice(0, max)

export const parseRecent = (raw: string | null): string[] => {
    try {
        const list: unknown = JSON.parse(raw ?? "[]")
        return Array.isArray(list) ? list.filter((x) => typeof x === "string") : []
    } catch {
        return []
    }
}
