// Faixa na grade: capa grande, título e os mesmos menus da linha.
import { CircleArrowDown, Heart, MoreHorizontal, Play } from "lucide-react"
import { motion } from "motion/react"
import { AddToPlaylistButton } from "@/components/Menus/add-to-playlist-button"
import { contextParts, dropdownParts } from "@/components/Menus/menu-parts"
import { SelectionMenuItems } from "@/components/Menus/selection-menu-items"
import { TrackMenuItems } from "@/components/Menus/track-menu-items"
import { Cover, Equalizer } from "@/components/shared/glyphs"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/components/ui/context-menu"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useLibrary } from "@/hooks/library/use-library"
import { usePlayer } from "@/hooks/player/use-player"
import { cn } from "@/lib/utils"
import { selectOnClick } from "./select-handlers"
import type { TrackRowProps } from "./types"

// sobre a capa: fundo escuro em qualquer tema
const overlayButton = "bg-black/60 text-white hover:bg-black/80 hover:text-white"

export function TrackCard(props: TrackRowProps) {
    const { track, position, ids, cached, playlist, selected, group, onSelect } = props
    const selecting = group.length > 0
    const bulk = selected && group.length > 1
    const { toggleFavorite } = useLibrary()
    const player = usePlayer()
    const active = player.current?.id === track.id

    return (
        <ContextMenu>
            <ContextMenuTrigger
                render={
                    <motion.li
                        initial={{ opacity: 0, scale: 0.94, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ delay: Math.min(position, 12) * 0.025 }}
                        onClickCapture={selectOnClick(selecting, onSelect)}
                        className={cn(
                            "group hover:bg-muted/60 data-popup-open:bg-muted rounded-md p-2",
                            selected && "bg-muted hover:bg-muted",
                        )}
                    />
                }
            >
                <div className="relative">
                    <button
                        type="button"
                        data-track
                        aria-label={`Tocar ${track.title}`}
                        onClick={() => player.play(track.id, ids)}
                        className="focus-visible:ring-ring relative block w-full rounded-md outline-none focus-visible:ring-2"
                    >
                        <Cover src={track.coverUrl} className="w-full" />
                        <span className="absolute inset-0 flex items-center justify-center rounded-md bg-black/20 text-white opacity-0 group-hover:opacity-100">
                            <Play className="size-8 fill-current drop-shadow-md" />
                        </span>
                    </button>
                    <span
                        data-action
                        className={cn(
                            "absolute top-2 left-2 flex opacity-0 group-hover:opacity-100 has-focus-visible:opacity-100",
                            selecting && "opacity-100",
                        )}
                    >
                        <Checkbox
                            checked={selected}
                            aria-label={`Selecionar ${track.title}`}
                            onClick={(e) => onSelect(e.shiftKey)}
                            className="bg-background/80 size-5"
                        />
                    </span>
                    {!selecting && (
                        <span className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 has-focus-visible:opacity-100 has-data-popup-open:opacity-100">
                            <Tip label={track.favorite ? "Desfavoritar" : "Favoritar"}>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={track.favorite ? "Desfavoritar" : "Favoritar"}
                                    aria-pressed={track.favorite}
                                    onClick={() => toggleFavorite(track.id)}
                                    className={overlayButton}
                                >
                                    <Heart className={cn(track.favorite && "fill-current")} />
                                </Button>
                            </Tip>
                            <AddToPlaylistButton tracks={[track]} className={overlayButton} />
                        </span>
                    )}
                </div>
                <div className="flex items-start gap-1 pt-2">
                    <div className="min-w-0 flex-1">
                        <p className={cn("flex items-center gap-1.5 text-sm", active && "text-primary font-semibold")}>
                            {active && <Equalizer playing={player.playing} />}
                            <span data-title className="truncate">
                                {track.title}
                            </span>
                        </p>
                        <p className="text-muted-foreground flex items-center gap-1 text-xs">
                            {cached && (
                                <CircleArrowDown className="size-3 shrink-0" aria-label="Disponível sem conexão" />
                            )}
                            {track.favorite && <Heart className="size-3 shrink-0 fill-current" aria-label="Favorita" />}
                            <span className="truncate">{track.artist}</span>
                        </p>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={<Button variant="ghost" size="icon-sm" aria-label={`Ações de ${track.title}`} />}
                        >
                            <MoreHorizontal />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-auto max-w-80 min-w-60">
                            {bulk ? (
                                <SelectionMenuItems menu={dropdownParts} tracks={group} playlist={playlist} />
                            ) : (
                                <TrackMenuItems menu={dropdownParts} track={track} playlist={playlist} />
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </ContextMenuTrigger>
            <ContextMenuContent className="w-auto max-w-80 min-w-60">
                {bulk ? (
                    <SelectionMenuItems menu={contextParts} tracks={group} playlist={playlist} />
                ) : (
                    <TrackMenuItems menu={contextParts} track={track} playlist={playlist} />
                )}
            </ContextMenuContent>
        </ContextMenu>
    )
}
