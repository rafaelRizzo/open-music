// Minimizar, maximizar e fechar da janela sem moldura.
import { Quit, WindowIsMaximised, WindowMinimise, WindowToggleMaximise } from "@wails/runtime/runtime"
import { Copy, Minus, Square, X } from "lucide-react"
import { type CSSProperties, useEffect, useState } from "react"
import { flushPrefs } from "@/lib/prefs"
import { cn } from "@/lib/utils"

// propriedade lida pelo Wails para saber o que arrasta a janela
export const drag = { "--wails-draggable": "drag" } as CSSProperties
export const noDrag = { "--wails-draggable": "no-drag" } as CSSProperties

const buttonClass =
    "flex h-full w-11 items-center justify-center text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted"

export function useMaximised() {
    const [maximised, setMaximised] = useState(false)
    useEffect(() => {
        const sync = () => WindowIsMaximised().then(setMaximised)
        sync()
        window.addEventListener("resize", sync)
        return () => window.removeEventListener("resize", sync)
    }, [])
    return maximised
}

export function WindowControls({ maximised }: { maximised: boolean }) {
    return (
        <div style={noDrag} className="flex h-full">
            <button type="button" className={buttonClass} aria-label="Minimizar" onClick={WindowMinimise}>
                <Minus className="size-3.5" />
            </button>
            <button
                type="button"
                className={buttonClass}
                aria-label={maximised ? "Restaurar" : "Maximizar"}
                onClick={WindowToggleMaximise}
            >
                {maximised ? <Copy className="size-3 -scale-x-100" /> : <Square className="size-3" />}
            </button>
            <button
                type="button"
                className={cn(buttonClass, "hover:bg-destructive hover:text-white")}
                aria-label="Fechar"
                onClick={() => {
                    flushPrefs()
                    Quit()
                }}
            >
                <X className="size-4" />
            </button>
        </div>
    )
}
