// Ctrl ou shift marcam; com algo marcado, o clique simples também.
import type { MouseEvent } from "react"

export const selectOnClick = (selecting: boolean, onSelect: (range: boolean) => void) => (e: MouseEvent) => {
    const target = e.target as HTMLElement
    // menus são portais (fora do li) e os demais botões seguem com a própria ação
    if (!e.currentTarget.contains(target) || target.closest("[data-action], button:not([data-track])")) return
    if (!(selecting || e.ctrlKey || e.metaKey || e.shiftKey)) return
    e.preventDefault()
    e.stopPropagation()
    onSelect(e.shiftKey)
}
