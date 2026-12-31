// Fila de importação: um link por vez, com progresso vindo de eventos do Go.
// Fica fora do React para sobreviver a qualquer tela que desmonte o campo.
import { type QueryClient, useQueryClient } from "@tanstack/react-query"
import { CancelImport, Import } from "@wails/go/app/App"
import { EventsOn } from "@wails/runtime/runtime"
import { useSyncExternalStore } from "react"
import { toast } from "sonner"
import { audioPrefs } from "@/lib/audio-prefs"
import { errorMessage } from "@/lib/format"
import { libraryKey } from "./use-library"

export type ImportProgress = { percent: number; item: number; total: number; stage: string }
export type ImportItem = { id: number; link: string; wholeList: boolean; error?: string; done?: boolean }

export type ImportSpeed = { down: number; up: number }
export type ImportTrack = { id: number; title: string; stage: string; percent: number }

type State = {
    items: ImportItem[]
    current: number | null
    progress: ImportProgress | null
    speed: ImportSpeed | null
    cancelling: boolean
    tracks: ImportTrack[]
}

let state: State = { items: [], current: null, progress: null, speed: null, cancelling: false, tracks: [] }
let nextId = 0
const listeners = new Set<() => void>()

const set = (patch: Partial<State>) => {
    state = { ...state, ...patch }
    for (const listener of listeners) listener()
}
const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}
const remove = (id: number) => set({ items: state.items.filter((i) => i.id !== id) })
// parar os processos leva um instante: a tela diz que o clique valeu
const cancel = () => {
    set({ cancelling: true })
    CancelImport()
}

let listening = false
let refresh: ReturnType<typeof setTimeout> | undefined
// tempo do efeito de "pronta" antes da linha sair
const doneMs = 900
// espelha errBlocked em internal/app/import.go
const blocked = "O YouTube bloqueou"

// com o bloqueio, o resto da fila também falharia: marca tudo para tentar depois
const stopQueue = (message: string) => {
    if (message.startsWith(blocked)) {
        set({ items: state.items.map((i) => (i.done ? i : { ...i, error: message })) })
    }
}

const run = async (client: QueryClient) => {
    if (state.current !== null) return
    const item = state.items.find((i) => !i.error && !i.done)
    if (!item) return
    set({ current: item.id, progress: null })
    try {
        const { format, quality } = audioPrefs()
        const res = await Import(item.link, item.wholeList, format, quality)
        client.setQueryData(libraryKey, res.library)
        const added = res.added === 1 ? "1 música adicionada" : `${res.added} músicas adicionadas`
        toast.success(res.added ? added : "Você já tem essas músicas")
        // o que falhou fica na tela até a pessoa ler; repetir baixa só o que falta
        if (res.warning) {
            set({ items: state.items.map((i) => (i.id === item.id ? { ...i, error: res.warning } : i)) })
            stopQueue(res.warning)
        } else {
            set({ items: state.items.map((i) => (i.id === item.id ? { ...i, done: true } : i)) })
            setTimeout(remove, doneMs, item.id)
        }
    } catch (err) {
        const message = errorMessage(err)
        if (message === "Importação cancelada") remove(item.id)
        else set({ items: state.items.map((i) => (i.id === item.id ? { ...i, error: message } : i)) })
        stopQueue(message)
        // o que subiu antes da falha já está salvo
        client.invalidateQueries({ queryKey: libraryKey })
    }
    set({ current: null, progress: null, speed: null, cancelling: false, tracks: [] })
    run(client)
}

export function useImport() {
    const client = useQueryClient()
    const snapshot = useSyncExternalStore(subscribe, () => state)

    const enqueue = (links: string[], wholeList: boolean) => {
        if (!listening) {
            listening = true
            EventsOn("import:progress", (progress: ImportProgress) => {
                set({ progress })
                // em lote cada faixa pronta já aparece na lista
                // no máximo uma releitura a cada 2 s: biblioteca grande pesa
                if (progress.stage === "batch" && progress.item && !refresh) {
                    refresh = setTimeout(() => {
                        refresh = undefined
                        client.invalidateQueries({ queryKey: libraryKey })
                    }, 2000)
                }
            })
            EventsOn("import:track", (track: ImportTrack) => {
                const others = state.tracks.filter((t) => t.id !== track.id)
                set({ tracks: [...others, track].sort((a, b) => a.id - b.id) })
                // terminada, fica um instante na tela; pelo objeto, para não tirar a de outra importação
                if (track.stage === "done" || track.stage === "failed") {
                    setTimeout(() => set({ tracks: state.tracks.filter((t) => t !== track) }), doneMs)
                }
            })
            EventsOn("import:speed", (speed: ImportSpeed) => set({ speed }))
        }
        const queued = new Set(state.items.filter((i) => !i.error && !i.done).map((i) => i.link))
        const added = links.filter((l) => !queued.has(l)).map((link) => ({ id: ++nextId, link, wholeList }))
        // um link que falhou e foi colado de novo substitui a linha do erro
        set({ items: [...state.items.filter((i) => !(i.error && links.includes(i.link))), ...added] })
        run(client)
    }

    const retry = (id: number) => {
        set({ items: state.items.map((i) => (i.id === id ? { ...i, error: undefined } : i)) })
        run(client)
    }

    return { ...snapshot, enqueue, remove, retry, cancel }
}
