// Parser de letra sincronizada no formato LRC.
export type LyricLine = { time: number; text: string }

export const parseLrc = (lrc: string): LyricLine[] => {
    const lines: LyricLine[] = []
    for (const raw of lrc.split("\n")) {
        const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)(?::(\d+))?\]/g)]
        const text = raw.replace(/\[[^\]]*\]/g, "").trim()
        // alguns arquivos usam mm:ss:cc
        for (const [, min, sec, cents = "0"] of stamps) {
            lines.push({ time: Number(min) * 60 + Number(sec) + Number(`0.${cents}`), text })
        }
    }
    return lines.sort((a, b) => a.time - b.time)
}

export const activeLine = (lines: readonly LyricLine[], time: number) => lines.findLastIndex((l) => l.time <= time)

// Letra sem tempo (ideia do dynamic-lite): cada verso dura conforme o tamanho. É aproximação, não sincronia.
export const estimateLines = (text: string, duration: number): LyricLine[] => {
    const edge = 0.05 // introdução e final sem verso novo
    const weight = 12 // verso curto não passa voando
    const verses = text
        .split("\n")
        .map((v) => v.trim())
        .filter(Boolean)
    const total = verses.reduce((sum, v) => sum + v.length + weight, 0)
    let done = 0
    return verses.map((verse) => {
        const time = duration * (edge + (1 - 2 * edge) * (done / total))
        done += verse.length + weight
        return { time, text: verse }
    })
}
