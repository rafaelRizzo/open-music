// O que o player lembra entre aberturas: ajustes, fila, faixa e posição.
export type Repeat = "off" | "all" | "one"

export type PlayerState = {
    volume: number
    speed: number
    shuffled: boolean
    repeat: Repeat
    trackId: string | null
    source: string[]
    queue: string[]
}

const fallback: PlayerState = {
    volume: 1,
    speed: 1,
    shuffled: false,
    repeat: "off",
    trackId: null,
    source: [],
    queue: [],
}

export const stateKey = "player-state"
// posição à parte: muda várias vezes por segundo e a fila pode ser grande
export const timeKey = "player-time"

export const parsePlayerState = (raw: string | null): PlayerState => {
    try {
        const saved = { ...fallback, ...JSON.parse(raw ?? "{}") }
        // volume fora de 0..1 faz o <audio> lançar
        saved.volume = saved.volume >= 0 && saved.volume <= 1 ? saved.volume : 1
        return saved
    } catch {
        return fallback
    }
}
