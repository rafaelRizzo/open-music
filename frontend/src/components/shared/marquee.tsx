// Texto de uma linha que desliza quando não cabe. Sem animações no sistema, corta com reticências.
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react"

const speed = 40 // px por segundo

export function Marquee({ children }: { children: string }) {
    const ref = useRef<HTMLSpanElement>(null)
    const [overflow, setOverflow] = useState(0)

    useLayoutEffect(() => {
        const text = ref.current
        const box = text?.parentElement
        if (!text || !box) return
        // observa os dois: a janela muda a caixa, o nome editado muda o texto
        const observer = new ResizeObserver(() => setOverflow(Math.max(0, text.scrollWidth - box.clientWidth)))
        observer.observe(box)
        observer.observe(text)
        return () => observer.disconnect()
    }, [])

    // cada sentido tem 15% de pausa em cada ponta, então o movimento usa 70% do ciclo
    const style = { "--overflow": `-${overflow}px`, animationDuration: `${overflow / speed / 0.7}s` }

    return (
        <span className="block overflow-hidden whitespace-nowrap">
            <span
                ref={ref}
                style={style as CSSProperties}
                className={`inline-block motion-reduce:block motion-reduce:animate-none motion-reduce:truncate [[data-minimised]_&]:[animation-play-state:paused]! ${overflow ? "animate-[marquee_linear_infinite_alternate]" : ""}`}
            >
                {children}
            </span>
        </span>
    )
}
