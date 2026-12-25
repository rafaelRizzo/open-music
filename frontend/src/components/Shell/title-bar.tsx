// Barra de título própria (janela sem moldura): faixa atual, arrastar, minimizar, maximizar e fechar.

import { WindowGetSize, WindowSetPosition, WindowToggleMaximise, WindowUnmaximise } from "@wails/runtime/runtime"
import { motion } from "motion/react"
import type { MouseEvent } from "react"
import { Disc } from "@/components/shared/glyphs"
import { usePlayer } from "@/hooks/player/use-player"
import { isMac } from "@/lib/platform"
import { drag, noDrag, useMaximised, WindowControls } from "./window-controls"

// o arrasto do Wails não solta uma janela maximizada: restaura sob o cursor e então arrasta
const dragMaximised = (down: MouseEvent) => {
    if (down.button !== 0 || (down.target as HTMLElement).closest("button")) return
    const stop = () => {
        window.removeEventListener("mousemove", move)
        window.removeEventListener("mouseup", stop)
    }
    const move = async (e: globalThis.MouseEvent) => {
        if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 5) return
        stop()
        const ratio = down.clientX / window.innerWidth
        const { screenX } = e
        const left = (window.screen as Screen & { availLeft?: number }).availLeft ?? 0
        WindowUnmaximise()
        const { w } = await WindowGetSize()
        WindowSetPosition(Math.round(screenX - left - w * ratio), 0)
        ;(window as Window & { WailsInvoke?: (message: string) => void }).WailsInvoke?.("drag")
    }
    window.addEventListener("mousemove", move)
    window.addEventListener("mouseup", stop)
}

export function TitleBar() {
    const { current } = usePlayer()
    const maximised = useMaximised()
    // o macOS arrasta e solta a janela maximizada sozinho
    const restoreOnDrag = maximised && !isMac

    return (
        // biome-ignore lint/a11y/noStaticElementInteractions: duplo clique é atalho de mouse; o teclado usa o botão Maximizar
        <header
            style={restoreOnDrag ? noDrag : drag}
            onMouseDown={restoreOnDrag ? dragMaximised : undefined}
            onDoubleClick={(e) => !(e.target as HTMLElement).closest("button") && WindowToggleMaximise()}
            className="relative flex h-9 shrink-0 items-center justify-end select-none"
        >
            <div className="absolute left-1/2 flex max-w-[50%] -translate-x-1/2 items-center gap-2 text-xs font-semibold tracking-tight">
                {current ? (
                    <>
                        <Disc src={current.coverUrl} playing={false} className="size-5" />
                        <span data-title className="truncate">
                            {current.title}
                        </span>
                        <span className="text-muted-foreground truncate font-normal">{current.artist}</span>
                    </>
                ) : (
                    <>
                        <motion.svg
                            viewBox="0 0 20 20"
                            className="size-3.5"
                            aria-hidden="true"
                            initial={{ rotate: -180 }}
                            animate={{ rotate: 0 }}
                            fill="none"
                            stroke="currentColor"
                        >
                            <circle cx="10" cy="10" r="8.5" strokeWidth="1.5" />
                            <circle cx="10" cy="10" r="2.5" fill="currentColor" />
                            <path d="M10 4.5a5.5 5.5 0 0 1 5.5 5.5" strokeLinecap="round" />
                        </motion.svg>
                        open-music
                    </>
                )}
            </div>
            {/* no macOS os botões são os nativos, à esquerda */}
            {!isMac && <WindowControls maximised={maximised} />}
        </header>
    )
}
