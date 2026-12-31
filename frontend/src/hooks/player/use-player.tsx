// Player: um único <audio>, fila, aleatório, velocidade e teclas de mídia.

import { AudioURL } from "@wails/go/app/App"
import { createContext, type ReactNode, use, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"
import { useLibrary } from "@/hooks/library/use-library"
import { errorMessage } from "@/lib/format"
import { activeLine, type LyricLine } from "@/lib/lrc"
import { isMac } from "@/lib/platform"
import { parsePlayerState, stateKey, timeKey } from "@/lib/player-state"
import { flushPrefs, savePref } from "@/lib/prefs"
import { buildQueue, insertAfter, neighbor } from "@/lib/queue"
import { parseRecent, pushRecent, recentKey } from "@/lib/recent"

export const speeds = [1, 1.25, 1.5, 1.75, 2] as const

const audio = new Audio()

// lido uma vez, antes que o <audio> vazio grave posição 0 por cima
const saved = parsePlayerState(localStorage.getItem(stateKey))
const savedTime = Number(localStorage.getItem(timeKey)) || 0
audio.volume = saved.volume

export const currentTime = () => audio.currentTime

// mesmo id: a falha do play() e o evento de erro viram um aviso só
const audioError = (message: string) => toast.error(message, { id: "audio" })

// quem usa a última tecla de navegação está no teclado: aí o espaço é do botão focado
let byKeyboard = false
window.addEventListener(
    "keydown",
    (e) => {
        if (e.key === "Tab") byKeyboard = true
    },
    true,
)
window.addEventListener(
    "pointerdown",
    () => {
        byKeyboard = false
    },
    true,
)

const ownKeys = "input, textarea, [role=menu], [role=slider], [role=dialog], [role=alertdialog], [role=separator]"
const ownSpace = `${ownKeys}, button:not([data-track]), [role=switch], [role=checkbox], [role=tab], a`

// tempo fora do contexto: só re-renderiza quem usa, e só quando o valor escolhido muda
export function useAudioTime(select = (time: number) => time) {
    return useSyncExternalStore(
        (notify) => {
            audio.addEventListener("timeupdate", notify)
            audio.addEventListener("emptied", notify)
            return () => {
                audio.removeEventListener("timeupdate", notify)
                audio.removeEventListener("emptied", notify)
            }
        },
        () => select(audio.currentTime),
    )
}

// a troca de linha sai um pouco antes, para a animação terminar junto com a voz
const lineLead = 0.2

// linha da letra tocando: timeupdate só vem a cada 250 ms, então um timer marca o instante da próxima
export function useActiveLine(lines: readonly LyricLine[], offset: number) {
    const position = () => audio.currentTime + offset + lineLead
    return useSyncExternalStore(
        (notify) => {
            let timer: number | undefined
            const sync = () => {
                clearTimeout(timer)
                notify()
                const next = lines[activeLine(lines, position()) + 1]
                if (next && !audio.paused) {
                    timer = window.setTimeout(
                        sync,
                        Math.max(30, ((next.time - position()) / audio.playbackRate) * 1000),
                    )
                }
            }
            const events = ["timeupdate", "play", "pause", "seeked", "ratechange", "emptied"]
            for (const event of events) audio.addEventListener(event, sync)
            sync()
            return () => {
                clearTimeout(timer)
                for (const event of events) audio.removeEventListener(event, sync)
            }
        },
        () => activeLine(lines, position()),
    )
}

function usePlayerState() {
    const { tracks, loading } = useLibrary()
    const [currentId, setCurrentId] = useState(saved.trackId)
    const [playing, setPlaying] = useState(false)
    const [shuffled, setShuffled] = useState(saved.shuffled)
    const [speed, setSpeed] = useState(saved.speed)
    const [repeat, setRepeat] = useState(saved.repeat)
    const [volume, setVolume] = useState(saved.volume)
    // ordem da lista em que se deu play; a fila aleatória é derivada dela
    const source = useRef(saved.source)
    const queue = useRef(saved.queue)
    const request = useRef(0)
    const [recent, setRecent] = useState(() => parseRecent(localStorage.getItem(recentKey)))
    useEffect(() => savePref(recentKey, JSON.stringify(recent)), [recent])
    // postas à mão na fila; não é salvo: depois de reabrir, "adicionar" volta a entrar logo após a atual
    const added = useRef(new Set<string>())
    // a fila vive num ref: isto avisa a tela (e a gravação) quando ela muda
    const [queueVersion, setQueueVersion] = useState(0)
    const queueChanged = () => setQueueVersion((n) => n + 1)

    const current = tracks.find((t) => t.id === currentId) ?? null
    // Set: a fila inteira é conferida a cada render
    const known = useMemo(() => new Set(tracks.map((t) => t.id)), [tracks])
    const exists = (id: string) => known.has(id)

    const load = async (id: string, resumeAt?: number) => {
        const mine = ++request.current
        added.current.delete(id)
        setCurrentId(id)
        audio.pause()
        // sem isto, uma falha abaixo deixaria o play tocando a faixa anterior
        audio.removeAttribute("src")
        audio.load()
        try {
            const url = await AudioURL(id)
            if (mine !== request.current) return // outro clique chegou antes
            audio.src = url
            audio.defaultPlaybackRate = audio.playbackRate = speed
            // reabertura: deixa parado onde estava
            if (resumeAt === undefined) {
                await audio.play()
                setRecent((list) => pushRecent(list, id))
            } else audio.currentTime = resumeAt
        } catch (err) {
            if (mine === request.current && (err as Error)?.name !== "AbortError") audioError(errorMessage(err))
        }
    }

    const play = (id: string, ids: string[], random = shuffled) => {
        added.current.clear()
        source.current = ids
        queue.current = buildQueue(ids, id, random)
        queueChanged()
        load(id)
    }

    // toca uma lista do começo, ou numa ordem sorteada
    const playList = (ids: string[], random: boolean) => {
        const valid = ids.filter(exists)
        if (!valid.length) return
        setShuffled(random)
        play(valid[random ? Math.floor(Math.random() * valid.length) : 0], valid, random)
    }

    // false = nada mudou (já é a faixa atual)
    const insert = (id: string, last: boolean) => {
        if (!currentId) {
            if (!last) play(id, [id])
            else {
                // "adicionar à fila" sem nada tocando deixa pronta, sem tocar
                source.current = [id]
                queue.current = [id]
                queueChanged()
                load(id, 0)
            }
            return true
        }
        if (id === currentId) return false
        const skip = last ? added.current : undefined
        queue.current = insertAfter(queue.current, id, currentId, skip)
        source.current = insertAfter(source.current, id, currentId, skip)
        added.current.add(id)
        queueChanged()
        return true
    }
    const playNext = (id: string) => insert(id, false)
    const addToQueue = (id: string) => insert(id, true)

    // também sai da origem: religar o aleatório não a traz de volta
    const removeFromQueue = (id: string) => {
        for (const list of [queue, source]) list.current = list.current.filter((x) => x !== id)
        queueChanged()
    }

    const upcoming = currentId ? queue.current.slice(queue.current.indexOf(currentId) + 1).filter(exists) : []

    const played = () => (currentId ? queue.current.slice(0, queue.current.indexOf(currentId) + 1) : [])

    // nova ordem das primeiras da fila; o que passa delas continua depois
    const setUpcoming = (ids: string[]) => {
        const moved = new Set(ids)
        queue.current = [...played(), ...ids, ...upcoming.filter((id) => !moved.has(id))]
        queueChanged()
    }

    const clearQueue = () => {
        queue.current = played()
        const kept = new Set(queue.current)
        source.current = source.current.filter((id) => kept.has(id))
        added.current.clear()
        queueChanged()
    }

    const toggle = () => {
        if (!current) {
            if (tracks[0])
                play(
                    tracks[0].id,
                    tracks.map((t) => t.id),
                )
            return
        }
        if (audio.paused) audio.play().catch(() => load(current.id))
        else audio.pause()
    }

    const next = () => {
        if (!currentId) return
        // no fim da fila, repetindo a lista, volta à primeira
        const id = neighbor(queue.current, currentId, 1, exists) ?? (repeat === "all" && queue.current.find(exists))
        if (id) load(id)
    }

    const onFinished = () => {
        if (repeat !== "one") return next()
        audio.currentTime = 0
        audio.play()
    }

    const cycleRepeat = () => setRepeat(({ off: "all", all: "one", one: "off" } as const)[repeat])

    const previous = () => {
        const id = currentId && neighbor(queue.current, currentId, -1, exists)
        if (id && audio.currentTime < 3) load(id)
        else audio.currentTime = 0
    }

    const toggleShuffle = () => {
        setShuffled(!shuffled)
        if (currentId) queue.current = buildQueue(source.current, currentId, !shuffled)
        queueChanged()
    }

    const changeSpeed = (value: number) => {
        setSpeed(value)
        audio.defaultPlaybackRate = audio.playbackRate = value
    }

    const changeVolume = (value: number) => {
        setVolume(value)
        audio.volume = value
    }

    const seek = (time: number) => {
        audio.currentTime = time
    }

    // reativar volta ao volume de antes, não ao máximo
    const unmuted = useRef(saved.volume || 1)
    const toggleMute = () => {
        if (volume) unmuted.current = volume
        changeVolume(volume ? 0 : unmuted.current)
    }

    // Ctrl (Cmd) + setas: faixa e volume. Setas sozinhas: 5 s
    const onArrow = (key: string, mod: boolean) => {
        if (mod && key === "ArrowRight") next()
        else if (mod && key === "ArrowLeft") previous()
        else if (mod) changeVolume(Math.min(1, Math.max(0, audio.volume + (key === "ArrowUp" ? 0.05 : -0.05))))
        else if (key === "ArrowRight") seek(audio.currentTime + 5)
        else if (key === "ArrowLeft") seek(audio.currentTime - 5)
        else return false
        return true
    }

    // handlers sempre atuais sem reassinar eventos a cada render
    const actions = useRef({ toggle, next, previous, onFinished, onArrow })
    actions.current = { toggle, next, previous, onFinished, onArrow }

    useEffect(() => {
        const onState = () => {
            setPlaying(!audio.paused)
            if (audio.paused) flushPrefs()
        }
        const onEnded = () => actions.current.onFinished()
        const onKey = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement
            const mod = isMac ? e.metaKey : e.ctrlKey
            if (e.defaultPrevented || e.altKey) return
            if (e.code === "Space" && !mod) {
                if (target.closest(byKeyboard ? ownSpace : ownKeys)) return
                e.preventDefault()
                // botão clicado com o mouse mantém o foco: sem soltar, o keyup clicaria nele
                if (!byKeyboard) (document.activeElement as HTMLElement | null)?.blur()
                actions.current.toggle()
            } else if (e.key.startsWith("Arrow") && !e.shiftKey && !target.closest(`${ownKeys}, [role=tab]`)) {
                if (actions.current.onArrow(e.key, mod)) e.preventDefault()
            }
        }
        const onError = () => audio.getAttribute("src") && audioError("Não deu para tocar essa música")
        const onTime = () => savePref(timeKey, String(audio.currentTime), 10_000)
        audio.addEventListener("timeupdate", onTime)
        for (const ev of ["play", "pause", "emptied"]) audio.addEventListener(ev, onState)
        audio.addEventListener("ended", onEnded)
        audio.addEventListener("error", onError)
        window.addEventListener("keydown", onKey)
        navigator.mediaSession?.setActionHandler("play", () => audio.paused && actions.current.toggle())
        navigator.mediaSession?.setActionHandler("pause", () => audio.pause())
        navigator.mediaSession?.setActionHandler("nexttrack", () => actions.current.next())
        navigator.mediaSession?.setActionHandler("previoustrack", () => actions.current.previous())
        return () => {
            audio.removeEventListener("timeupdate", onTime)
            for (const ev of ["play", "pause", "emptied"]) audio.removeEventListener(ev, onState)
            audio.removeEventListener("ended", onEnded)
            audio.removeEventListener("error", onError)
            window.removeEventListener("keydown", onKey)
        }
    }, [])

    useEffect(() => {
        if (!current || !navigator.mediaSession) return
        navigator.mediaSession.metadata = new MediaMetadata({
            title: current.title,
            artist: current.artist,
            album: current.album,
            artwork: current.coverUrl ? [{ src: current.coverUrl }] : [],
        })
    }, [current])

    const restored = useRef(false)
    useEffect(() => {
        if (restored.current || loading) return
        restored.current = true
        if (current && !audio.src) load(current.id, savedTime)
    })

    // a fila muda junto com a faixa ou o aleatório
    // biome-ignore lint/correctness/useExhaustiveDependencies: a fila está num ref; queueVersion marca a mudança
    useEffect(() => {
        savePref(
            stateKey,
            JSON.stringify({
                volume,
                speed,
                shuffled,
                repeat,
                trackId: currentId,
                source: source.current,
                queue: queue.current,
            }),
        )
    }, [volume, speed, shuffled, repeat, currentId, queueVersion])

    // faixa apagada enquanto tocava
    useEffect(() => {
        if (loading || !currentId || current) return
        request.current++
        audio.removeAttribute("src")
        audio.load()
        setCurrentId(null)
    }, [loading, currentId, current])

    return {
        current,
        playing,
        shuffled,
        repeat,
        cycleRepeat,
        speed,
        volume,
        play,
        playList,
        playNext,
        addToQueue,
        playQueued: load,
        removeFromQueue,
        setUpcoming,
        clearQueue,
        toggleMute,
        upcoming,
        recent,
        toggle,
        next,
        previous,
        seek,
        toggleShuffle,
        changeSpeed,
        changeVolume,
    }
}

const PlayerContext = createContext<ReturnType<typeof usePlayerState> | null>(null)

export function PlayerProvider({ children }: { children: ReactNode }) {
    return <PlayerContext value={usePlayerState()}>{children}</PlayerContext>
}

export function usePlayer() {
    const player = use(PlayerContext)
    if (!player) throw new Error("usePlayer fora do PlayerProvider")
    return player
}
