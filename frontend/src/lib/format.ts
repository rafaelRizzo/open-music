// Formatação de tempo e de erros vindos do Go.
export const formatTime = (seconds: number) => {
    const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

// os erros do Go começam em minúscula; na tela viram frase
export const errorMessage = (err: unknown) => {
    const message = err instanceof Error ? err.message : String(err)
    return message.charAt(0).toUpperCase() + message.slice(1)
}

// para buscar: "cancao" acha "Canção"
export const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase()

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`

export const formatBytes = (bytes: number) => {
    if (bytes < 1024 ** 2) return `${Math.ceil(bytes / 1024)} KB`
    if (bytes < 1024 ** 3) return `${Math.round(bytes / 1024 ** 2)} MB`
    return `${(bytes / 1024 ** 3).toFixed(1).replace(".0", "")} GB`
}

export const formatSpeed = (bytesPerSecond: number) =>
    bytesPerSecond < 1024 ** 2
        ? `${Math.round(bytesPerSecond / 1024)} KB/s`
        : `${(bytesPerSecond / 1024 ** 2).toFixed(1).replace(".", ",")} MB/s`

const relative = new Intl.RelativeTimeFormat("pt-BR", { numeric: "always" })

// como no Spotify: recente em tempo relativo, antigo com a data. O Go grava em segundos
export const formatAdded = (unix: number, now = Date.now()) => {
    if (!unix) return ""
    const then = new Date(unix * 1000)
    const days = Math.floor((new Date(now).setHours(0, 0, 0, 0) - new Date(then).setHours(0, 0, 0, 0)) / 864e5)
    if (days <= 0) return "hoje"
    if (days < 7) return relative.format(-days, "day")
    if (days < 28) return relative.format(-Math.floor(days / 7), "week")
    return then.toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" })
}
