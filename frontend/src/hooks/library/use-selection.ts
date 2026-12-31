// Faixas marcadas numa lista, com os atalhos Ctrl+A (Cmd+A no macOS), Esc e Delete.
import { type RefObject, useEffect, useRef, useState } from "react"
import { isMac } from "@/lib/platform"
import { togglePicked, unpickEvent } from "@/lib/selection"

export function useSelection(
    ids: string[],
    list: RefObject<HTMLElement | null>,
    onDelete: (ids: string[], shift: boolean) => void,
) {
    const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
    const anchor = useRef<string | null>(null)
    // só conta o que está na tela: filtrar não deixa faixa escondida ser apagada
    const selected = ids.filter((id) => picked.has(id))

    const clear = () => setPicked(new Set())
    const selectAll = () => setPicked(new Set(ids))
    const toggle = (id: string, range: boolean) => {
        const from = range ? anchor.current : null
        setPicked((previous) => togglePicked(previous, ids, id, from))
        anchor.current = id
    }

    useEffect(() => {
        const onUnpick = (e: Event) => {
            const gone = (e as CustomEvent<string[]>).detail
            setPicked((previous) => new Set([...previous].filter((id) => !gone.includes(id))))
        }
        window.addEventListener(unpickEvent, onUnpick)
        return () => window.removeEventListener(unpickEvent, onUnpick)
    }, [])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            // campo de texto, menu e diálogo abertos ficam com as teclas
            const busy = (e.target as Element).closest(
                "input, textarea, [role=dialog], [role=alertdialog], [role=menu]",
            )
            // lista coberta pela tela da música ou pela letra não recebe atalho
            const box = list.current
            if (busy || !box?.checkVisibility() || box.closest("[inert]")) return
            if ((isMac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === "a") {
                e.preventDefault()
                selectAll()
            } else if (e.key === "Escape") clear()
            // a tecla "delete" do Mac envia Backspace
            else if ((e.key === "Delete" || (isMac && e.key === "Backspace")) && selected.length)
                onDelete(selected, e.shiftKey)
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    })

    return { selected, toggle, selectAll, clear }
}
