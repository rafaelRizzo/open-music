// Barra do player: disco, controles, progresso, velocidade, volume, letra e fila.
import { Link } from "@tanstack/react-router"
import { ListMusic, MicVocal } from "lucide-react"
import { useState } from "react"
import { contextParts } from "@/components/Menus/menu-parts"
import { TrackMenuItems } from "@/components/Menus/track-menu-items"
import { Disc } from "@/components/shared/glyphs"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/components/ui/context-menu"
import { Slider } from "@/components/ui/slider"
import { useAudioTime, usePlayer } from "@/hooks/player/use-player"
import { formatTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { FavoriteButton, PlaybackControls, SpeedMenu } from "./controls"
import type { PlayerBarProps } from "./types"
import { VolumeControl } from "./volume-control"

const first = (value: number | readonly number[]) => (typeof value === "number" ? value : value[0])

// sem bolinha: a área de arrasto é alta, a barra engrossa no hover e o polegar só aparece pelo teclado
const seekClass = cn(
    "[&>div]:h-5 [&>div]:cursor-pointer",
    "[&_[data-slot=slider-track]]:h-1! [&:active_[data-slot=slider-track]]:h-1.5! [&:hover_[data-slot=slider-track]]:h-1.5!",
    "[&_[data-slot=slider-thumb]]:opacity-0 [&_[data-slot=slider-thumb]:has(:focus-visible)]:opacity-100",
)

function SeekBar({ duration, disabled }: { duration: number; disabled: boolean }) {
    const { seek } = usePlayer()
    const time = useAudioTime()
    const [dragging, setDragging] = useState<number | null>(null)
    const shown = dragging ?? time

    return (
        <div className="text-muted-foreground flex w-full items-center gap-2 text-[0.625rem] tabular-nums">
            <span className="w-8 text-right">{formatTime(shown)}</span>
            <Slider
                aria-label="Posição na música"
                className={seekClass}
                thumbAlignment="center"
                value={[Math.min(shown, duration)]}
                max={duration || 1}
                disabled={disabled}
                onValueChange={(v) => setDragging(first(v))}
                onValueCommitted={(v) => {
                    seek(first(v))
                    setDragging(null)
                }}
            />
            <span className="w-8">{formatTime(duration)}</span>
        </div>
    )
}

const panels = [
    { id: "lyrics", label: "Letra", icon: MicVocal },
    { id: "queue", label: "Fila", icon: ListMusic },
]

export function PlayerBar({ panel, onTogglePanel, onExpand }: PlayerBarProps) {
    const player = usePlayer()
    const { current } = player

    return (
        <footer className="panel grid shrink-0 grid-cols-[1fr_2fr_1fr] items-center gap-4 px-4 py-3">
            <ContextMenu>
                <ContextMenuTrigger className="flex min-w-0 items-center gap-3">
                    <Tip label="Abrir a música">
                        <button
                            type="button"
                            aria-label="Abrir a música"
                            disabled={!current}
                            onClick={onExpand}
                            className="focus-visible:ring-ring shrink-0 rounded-full transition-transform outline-none hover:scale-105 focus-visible:ring-2 motion-reduce:transition-none"
                        >
                            <Disc src={current?.coverUrl} playing={player.playing} className="size-14" />
                        </button>
                    </Tip>
                    <div className="min-w-0">
                        <p data-title={current ? true : undefined} className="truncate text-sm font-medium">
                            {current?.title ?? "Nada tocando"}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                            {current?.artist && (
                                <Link
                                    to="/artists/$name"
                                    params={{ name: current.artist }}
                                    className="hover:text-foreground hover:underline"
                                >
                                    {current.artist}
                                </Link>
                            )}
                        </p>
                    </div>
                    <FavoriteButton />
                </ContextMenuTrigger>
                {current && (
                    <ContextMenuContent className="w-auto max-w-80 min-w-60">
                        <TrackMenuItems menu={contextParts} track={current} />
                    </ContextMenuContent>
                )}
            </ContextMenu>

            <div className="flex flex-col items-center gap-1">
                <PlaybackControls />
                <SeekBar key={current?.id} duration={current?.duration ?? 0} disabled={!current} />
            </div>

            <div className="flex items-center justify-end gap-2">
                <SpeedMenu />
                {panels.map(({ id, label, icon: Icon }) => (
                    <Tip key={id} label={label}>
                        <Button
                            variant={panel === id ? "secondary" : "ghost"}
                            size="icon"
                            aria-label={label}
                            aria-pressed={panel === id}
                            onClick={() => onTogglePanel(id)}
                        >
                            <Icon />
                        </Button>
                    </Tip>
                ))}
                <VolumeControl />
            </div>
        </footer>
    )
}
