// Fila de reprodução: ordem (normal ou aleatória) e vizinhos.
export const shuffle = <T>(items: readonly T[], random = Math.random): T[] => {
    const out = [...items]
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
}

// no aleatório a faixa atual vai para o começo, para a fila inteira tocar
export const buildQueue = (ids: readonly string[], current: string, shuffled: boolean) =>
    shuffled ? [current, ...shuffle(ids.filter((id) => id !== current))] : [...ids]

// pula ids que já saíram da biblioteca; null no fim (ou começo) da fila
export const neighbor = (queue: readonly string[], current: string, step: 1 | -1, exists: (id: string) => boolean) => {
    for (let i = queue.indexOf(current) + step; i >= 0 && i < queue.length; i += step) {
        if (exists(queue[i])) return queue[i]
    }
    return null
}

// põe o id depois da atual; com `skip`, depois das que já foram postas à mão (ordem de chegada)
export const insertAfter = (list: readonly string[], id: string, current: string, skip?: ReadonlySet<string>) => {
    const rest = list.filter((x) => x !== id)
    let at = rest.indexOf(current) + 1
    while (skip?.has(rest[at])) at++
    rest.splice(at, 0, id)
    return rest
}
