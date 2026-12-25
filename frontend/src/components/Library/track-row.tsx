// Linha de faixa: tocar, favoritar, menu de três pontos e de botão direito.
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
import { formatAdded, formatTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { selectOnClick } from "./select-handlers"
import type { TrackRowProps } from "./types"

export function TrackRow(props: TrackRowProps) {
    const { track, position, ids, cached, playlist, selected, group, onSelect } = props
    const selecting = group.length > 0
    // botão direito ou três pontos numa marcada age em todas
    const bulk = selected && group.length > 1
    const { toggleFavorite } = useLibrary()
    const player = usePlayer()
    const active = player.current?.id === track.id
    const play = () => player.play(track.id, ids)

    return (
        <ContextMenu>
            <ContextMenuTrigger
                render={
                    <motion.li
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(position, 12) * 0.02 }}
                        onClickCapture={selectOnClick(selecting, onSelect)}
                        onDoubleClick={(e) => {
                            // coração, capa e menus têm clique próprio (o menu é portal: fica fora do li)
                            const target = e.target as HTMLElement
                            if (selecting || e.ctrlKey || e.metaKey || e.shiftKey || !e.currentTarget.contains(target))
                                return
                            if (!target.closest("[data-action], button:not([data-title])")) play()
                        }}
                        className={cn(
                            "group hover:bg-muted/60 has-focus-visible:bg-muted/60 data-popup-open:bg-muted flex items-center gap-3 rounded-md px-3 py-1.5",
                            active && "bg-primary/10 hover:bg-primary/15",
                            selected && "bg-muted hover:bg-muted",
                        )}
                    />
                }
            >
                <span className="text-muted-foreground relative mr-2 flex w-6 justify-end text-xs tabular-nums">
                    <span className={cn("group-hover:invisible", active && "text-primary", selecting && "invisible")}>
                        {/* pausada, as barras viram três pontos: volta o número, em destaque */}
                        {active && player.playing ? (
                            <Equalizer playing />
                        ) : (
                            <span className={cn(active && "font-semibold")}>{position + 1}</span>
                        )}
                    </span>
                    <span
                        data-action
                        className={cn(
                            "absolute top-1/2 right-0 flex -translate-y-1/2 opacity-0 group-hover:opacity-100 has-focus-visible:opacity-100",
                            selecting && "opacity-100",
                        )}
                    >
                        <Checkbox
                            checked={selected}
                            aria-label={`Selecionar ${track.title}`}
                            onClick={(e) => onSelect(e.shiftKey)}
                        />
                    </span>
                </span>
                <button
                    type="button"
                    data-track
                    aria-label={`Tocar ${track.title}`}
                    onClick={play}
                    className="focus-visible:ring-ring relative shrink-0 rounded-md outline-none focus-visible:ring-2"
                >
                    <Cover src={track.coverUrl} className="size-10" />
                    <span className="absolute inset-0 flex items-center justify-center rounded-md bg-black/25 text-white opacity-0 group-hover:opacity-100">
                        <Play className="size-4 fill-current drop-shadow-md" />
                    </span>
                </button>
                {/* mouse: duplo clique na linha; teclado: Enter aqui (detail 0) */}
                <button
                    type="button"
                    data-track
                    data-title
                    onClick={(e) => e.detail === 0 && play()}
                    className="min-w-0 flex-[4] rounded-sm text-left outline-none"
                >
                    <span className="min-w-0">
                        <span
                            data-title
                            className={cn("block truncate text-sm", active && "text-primary font-semibold")}
                        >
                            {track.title}
                        </span>
                        <span className="text-muted-foreground block truncate text-xs">{track.artist}</span>
                    </span>
                </button>
                <span className="text-muted-foreground hidden min-w-0 flex-[2] truncate text-xs @3xl:block">
                    {track.album}
                </span>
                <span className="text-muted-foreground hidden w-32 text-xs tabular-nums @xl:block @3xl:w-auto @3xl:flex-[2]">
                    {formatAdded(track.addedAt)}
                </span>
                <span className="text-muted-foreground flex w-3.5 justify-center">
                    {cached && <CircleArrowDown className="size-3.5" aria-label="Disponível sem conexão" />}
                </span>
                <AddToPlaylistButton
                    tracks={[track]}
                    className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                />
                <Tip label={track.favorite ? "Desfavoritar" : "Favoritar"}>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={track.favorite ? "Desfavoritar" : "Favoritar"}
                        aria-pressed={track.favorite}
                        onClick={() => toggleFavorite(track.id)}
                        className={cn(
                            !track.favorite &&
                                "text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
                        )}
                    >
                        <Heart className={cn(track.favorite && "fill-current")} />
                    </Button>
                </Tip>
                <span className="text-muted-foreground w-14 text-right text-xs tabular-nums">
                    {formatTime(track.duration)}
                </span>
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
