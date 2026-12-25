// A música em tela grande: vinil com o progresso em órbita, e a letra passando embaixo.
import { ChevronDown } from "lucide-react"
import { motion } from "motion/react"
import { type PointerEvent, useEffect, useState } from "react"
import { Disc } from "@/components/shared/glyphs"
import { Marquee } from "@/components/shared/marquee"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { useAudioTime, usePlayer } from "@/hooks/player/use-player"
import { formatTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { FavoriteButton, RepeatButton, ShuffleButton, SpeedMenu, TransportButtons } from "./controls"
import { LyricsBackdrop, LyricsBody, useLyrics } from "./lyrics-panel"
import type { NowPlayingProps, OrbitProps } from "./types"
import { VolumeControl } from "./volume-control"

const radius = 194
const step = 5 // segundos por seta

// anel do progresso, que também avança: clique, arraste ou use as setas
function Orbit({ duration }: OrbitProps) {
    const { seek } = usePlayer()
    const time = useAudioTime()
    const [dragging, setDragging] = useState<number | null>(null)
    const shown = dragging ?? time
    const done = duration ? Math.min(shown / duration, 1) : 0

    // ângulo do ponteiro em relação ao topo vira fração da música
    const point = (e: PointerEvent<SVGElement>, previous: number | null) => {
        const box = (e.currentTarget.ownerSVGElement ?? e.currentTarget).getBoundingClientRect()
        const turn = Math.atan2(e.clientX - box.x - box.width / 2, box.y + box.height / 2 - e.clientY) / (2 * Math.PI)
        let fraction = (turn + 1) % 1
        // passar do topo arrastando não salta do fim para o começo
        if (previous !== null && Math.abs(fraction - previous / duration) > 0.5) {
            fraction = previous / duration > 0.5 ? 1 : 0
        }
        return fraction * duration
    }

    return (
        <div className="text-center">
            {/* biome-ignore lint/a11y/noSvgWithoutTitle: o nome está no slider; um title viraria dica nativa */}
            <svg viewBox="0 0 400 400" className="pointer-events-none absolute inset-0 overflow-visible">
                <circle cx="200" cy="200" r={radius} fill="none" className="stroke-foreground/15" strokeWidth="3" />
                <circle
                    cx="200"
                    cy="200"
                    r={radius}
                    fill="none"
                    className="stroke-foreground"
                    strokeWidth="3"
                    strokeLinecap="round"
                    pathLength="1"
                    strokeDasharray={`${done} 1`}
                    transform="rotate(-90 200 200)"
                />
                {/* faixa invisível e larga para acertar com o mouse; não cobre o disco */}
                <circle
                    cx="200"
                    cy="200"
                    r={radius}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="28"
                    role="slider"
                    tabIndex={0}
                    aria-label="Posição na música"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(duration)}
                    aria-valuenow={Math.round(shown)}
                    aria-valuetext={formatTime(shown)}
                    className="focus-visible:stroke-ring/40 [pointer-events:stroke] pointer-events-auto cursor-pointer touch-none outline-none"
                    onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId)
                        setDragging(point(e, null))
                    }}
                    onPointerMove={(e) => {
                        if (dragging !== null) setDragging(point(e, dragging))
                    }}
                    onPointerUp={(e) => {
                        if (dragging === null) return
                        seek(point(e, dragging))
                        setDragging(null)
                    }}
                    onPointerCancel={() => setDragging(null)}
                    onKeyDown={(e) => {
                        const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key]
                        if (!by) return
                        e.preventDefault()
                        seek(Math.max(0, Math.min(duration, time + by)))
                    }}
                />
            </svg>
            <p className="text-muted-foreground absolute inset-x-0 top-full text-[0.625rem] tabular-nums">
                {formatTime(shown)} / {formatTime(duration)}
            </p>
        </div>
    )
}

export function NowPlaying({ onClose }: NowPlayingProps) {
    const { current, playing } = usePlayer()
    const lyrics = useLyrics()
    // sem letra, o vinil e o título ficam no meio da tela
    const centered = !lyrics.isFetching && !lyrics.lines.length

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            // menu e diálogo abertos ficam com o Esc
            if (e.key !== "Escape" || (e.target as Element).closest("[role=dialog], [role=menu]")) return
            onClose()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose])

    if (!current) return null

    return (
        <motion.section
            aria-label="Tocando agora"
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
                "panel bg-background absolute inset-0 isolate z-20 flex flex-col items-center gap-2 overflow-hidden px-6 pt-4",
                centered && "justify-center pb-4",
            )}
        >
            {current.coverUrl && <LyricsBackdrop id={current.id} src={current.coverUrl} />}
            <Tip label="Fechar (Esc)">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Fechar"
                    className="absolute top-3 left-3 z-10"
                    onClick={onClose}
                >
                    <ChevronDown />
                </Button>
            </Tip>
            <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
                <SpeedMenu />
                <VolumeControl />
            </div>
            <motion.div layout="position" className="flex w-full shrink-0 flex-col items-center gap-2">
                <div className="group/disc relative mb-4 aspect-square w-[min(38vh,28rem)] shrink-0">
                    <Disc
                        src={current.coverUrl}
                        playing={playing}
                        className="absolute inset-[7.5%] shadow-[0_10px_24px_-8px_rgb(0_0_0/0.45)]"
                    />
                    {/* os controles só aparecem com o mouse no disco, ou pelo teclado */}
                    <div className="bg-background/75 absolute inset-[7.5%] z-10 flex flex-col items-center justify-center gap-2 rounded-full opacity-0 transition-opacity group-hover/disc:opacity-100 group-has-[:focus-visible]/disc:opacity-100">
                        <div className="flex items-center gap-2">
                            <TransportButtons />
                        </div>
                        <div className="flex items-center gap-2">
                            <ShuffleButton />
                            <FavoriteButton />
                            <RepeatButton />
                        </div>
                    </div>
                    <Orbit key={current.id} duration={current.duration} />
                </div>
                <div className="w-full shrink-0 space-y-0.5 text-center">
                    <h2 data-title className="text-2xl font-semibold tracking-tight">
                        <Marquee key={current.id}>{current.title}</Marquee>
                    </h2>
                    <p className="text-muted-foreground truncate text-sm">{current.artist}</p>
                    {centered && (
                        // aviso passageiro: some sozinho, mas guarda o lugar para o disco não pular
                        <motion.p
                            key={current.id}
                            animate={{ opacity: 0 }}
                            transition={{ delay: 4, duration: 0.6 }}
                            className="text-muted-foreground/70 pt-3 text-xs"
                        >
                            {lyrics.error ? "Não deu para buscar a letra" : "Letra não encontrada"}
                        </motion.p>
                    )}
                </div>
            </motion.div>
            {!centered && (
                <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col">
                    <LyricsBody large />
                </div>
            )}
        </motion.section>
    )
}
