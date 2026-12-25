// quem foi mandado para uma playlist deixa de estar marcado, venha da barra, do menu ou do diálogo
export const unpickEvent = "selection:unpick"
export const unpick = (ids: string[]) => window.dispatchEvent(new CustomEvent(unpickEvent, { detail: ids }))

// Marcar uma faixa, ou o intervalo desde a última marcada (shift).
export const togglePicked = (picked: ReadonlySet<string>, ids: string[], id: string, from: string | null) => {
    const next = new Set(picked)
    const start = from ? ids.indexOf(from) : -1
    if (start >= 0) {
        const end = ids.indexOf(id)
        for (const other of ids.slice(Math.min(start, end), Math.max(start, end) + 1)) next.add(other)
    } else if (!next.delete(id)) next.add(id)
    return next
}
