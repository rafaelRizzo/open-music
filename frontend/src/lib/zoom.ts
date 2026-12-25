// Limita o zoom do Ctrl + rolagem (fora dessa faixa o layout quebra) e mostra a porcentagem.
import { toast } from "sonner"

const min = 0.8
const max = 1.25
const key = "zoom-base"

export const zoomBlocked = (zoom: number, deltaY: number) =>
    (deltaY < 0 && zoom >= max - 0.01) || (deltaY > 0 && zoom <= min + 0.01)

export const initZoomLimit = () => {
    // o app abre em 100%; a escala do Windows é a base, guardada para sobreviver a um recarregamento
    // shortcut: trocar de monitor com outra escala desloca a base até reabrir o app
    const base = Number(sessionStorage.getItem(key)) || devicePixelRatio
    sessionStorage.setItem(key, String(base))
    // o zoom muda o devicePixelRatio e dispara resize; redimensionar a janela não muda a porcentagem
    let shown = Math.round((devicePixelRatio / base) * 100)
    window.addEventListener("resize", () => {
        const percent = Math.round((devicePixelRatio / base) * 100)
        if (percent === shown) return
        shown = percent
        toast(`Zoom ${percent}%`, { id: "zoom", duration: 1500 })
    })
    window.addEventListener(
        "wheel",
        (e) => {
            if (e.ctrlKey && zoomBlocked(devicePixelRatio / base, e.deltaY)) e.preventDefault()
        },
        { passive: false, capture: true },
    )
}
