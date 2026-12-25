// Lista de faixas de qualquer tela: cabeçalho, filtro e tocar tudo.
import { CircleArrowDown, CircleCheck, MoreHorizontal, Play, Search, Shuffle } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { useDialogs } from "@/components/Menus/dialogs-context"
import { dropdownParts } from "@/components/Menus/menu-parts"
import { PlaylistMenuItems } from "@/components/Menus/playlist-menu-items"
import { TextInput } from "@/components/shared/form/text-input"
import { EmptyRecord, Spinner } from "@/components/shared/glyphs"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useInfiniteScroll } from "@/hooks/library/use-infinite-scroll"
import { useLibrary } from "@/hooks/library/use-library"
import { useSelection } from "@/hooks/library/use-selection"
import { useTrackSort } from "@/hooks/library/use-track-sort"
import { useTrackView } from "@/hooks/library/use-track-view"
import { useCache } from "@/hooks/offline/use-cache"
import { usePlayer } from "@/hooks/player/use-player"
import { plural } from "@/lib/format"
import { sortTracks } from "@/lib/sort"
import { cn } from "@/lib/utils"
import { PlaylistCover } from "./playlist-cover"
import { SelectionBar } from "./selection-bar"
import { TrackCard } from "./track-card"
import { TrackHeader } from "./track-header"
import { TrackRow } from "./track-row"
import type { TrackListProps } from "./types"
import { ViewControls } from "./view-controls"

export function TrackList({ title, subtitle, tracks, emptyHint, playlist }: TrackListProps) {
    const player = usePlayer()
    const { status, cached, canDownload, isOffline, setOffline } = useCache()
    const [filter, setFilter] = useState("")

    const term = filter.trim().toLocaleLowerCase()
    const { sort, toggleSort, clearSort } = useTrackSort()
    const { view, changeView } = useTrackView()
    const Item = view === "grid" ? TrackCard : TrackRow
    const matches = term
        ? tracks.filter((t) => `${t.title} ${t.artist} ${t.album}`.toLocaleLowerCase().includes(term))
        : tracks
    // a fila de reprodução segue a ordem que está na tela
    const visible = sortTracks(matches, sort)
    const ids = visible.map((t) => t.id)
    const { count, hasMore, sentinel } = useInfiniteScroll(visible.length, `${term}|${sort?.key}|${sort?.desc}`)
    const { choosePlaylistCover } = useLibrary()
    const open = useDialogs()
    const byId = new Map(visible.map((t) => [t.id, t]))
    const pick = (chosen: string[]) => chosen.flatMap((id) => byId.get(id) ?? [])
    const selection = useSelection(ids, (chosen) => open({ kind: "deleteTracks", tracks: pick(chosen) }))
    const group = pick(selection.selected)

    const offline = !!playlist && isOffline(playlist.id)
    const downloading = offline && !!status && status.done < status.total

    return (
        <section className="relative flex min-h-0 flex-1 flex-col">
            <header className="flex flex-wrap items-end gap-3 px-6 pt-6 pb-4">
                {playlist && (
                    <Tip label="Escolher foto da playlist">
                        <button
                            type="button"
                            aria-label="Escolher foto da playlist"
                            onClick={() => choosePlaylistCover(playlist.id)}
                            className="focus-visible:ring-ring rounded-md outline-none hover:opacity-80 focus-visible:ring-2"
                        >
                            <PlaylistCover playlist={playlist} className="size-24" />
                        </button>
                    </Tip>
                )}
                <div className="min-w-48 flex-1">
                    <h1 className="truncate text-3xl font-semibold tracking-tighter">{title}</h1>
                    <p className="text-muted-foreground text-xs tabular-nums">
                        {subtitle ? `${subtitle} · ` : ""}
                        {plural(tracks.length, "música")}
                        {downloading && ` · baixando ${status.done}/${status.total}`}
                    </p>
                    {offline && status?.error && <p className="text-destructive text-xs">{status.error}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2" />
                        <TextInput
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            placeholder="Filtrar"
                            aria-label="Filtrar músicas"
                            className="w-40 pl-7"
                        />
                    </div>
                    {playlist && (
                        <>
                            {canDownload && (
                                <Button
                                    variant="outline"
                                    aria-pressed={offline}
                                    onClick={() => setOffline(playlist.id, !offline)}
                                >
                                    {downloading ? (
                                        <Spinner className="size-3.5" />
                                    ) : offline ? (
                                        <CircleCheck data-icon="inline-start" />
                                    ) : (
                                        <CircleArrowDown data-icon="inline-start" />
                                    )}
                                    {offline ? "Offline" : "Baixar"}
                                </Button>
                            )}
                            <DropdownMenu>
                                <Tip label="Ações da playlist">
                                    <DropdownMenuTrigger
                                        render={<Button variant="ghost" size="icon" aria-label="Ações da playlist" />}
                                    >
                                        <MoreHorizontal />
                                    </DropdownMenuTrigger>
                                </Tip>
                                <DropdownMenuContent align="end" className="w-auto max-w-80 min-w-60">
                                    <PlaylistMenuItems menu={dropdownParts} playlist={playlist} />
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </>
                    )}
                    <ViewControls view={view} onView={changeView} sort={sort} onSort={toggleSort} onClear={clearSort} />
                    <Button variant="outline" disabled={!ids.length} onClick={() => player.playList(ids, true)}>
                        <Shuffle data-icon="inline-start" /> Aleatório
                    </Button>
                    <Button disabled={!ids.length} onClick={() => player.playList(ids, false)}>
                        <Play data-icon="inline-start" /> Tocar
                    </Button>
                </div>
            </header>

            {visible.length === 0 ? (
                <EmptyRecord
                    title={term ? "Nenhum resultado" : "Ainda sem músicas"}
                    hint={term ? "Tente outro título, artista ou álbum." : emptyHint}
                />
            ) : (
                <ScrollArea className="min-h-0 flex-1">
                    {/* a chave refaz a lista na troca de visão, e os itens entram em cascata */}
                    <motion.ul
                        key={view}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className={cn(
                            view === "grid"
                                ? "grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-2 px-4 pb-4"
                                : "@container flex flex-col gap-1 px-3 pb-4",
                            // folga para a barra de seleção não cobrir o fim da lista
                            group.length > 0 && "pb-16",
                        )}
                    >
                        {view === "table" && <TrackHeader sort={sort} onSort={toggleSort} onClear={clearSort} />}
                        {visible.slice(0, count).map((t, i) => (
                            <Item
                                key={t.id}
                                track={t}
                                position={i}
                                ids={ids}
                                cached={cached.has(t.id)}
                                playlist={playlist}
                                selected={selection.selected.includes(t.id)}
                                group={group}
                                onSelect={(range) => selection.toggle(t.id, range)}
                            />
                        ))}
                        {hasMore && (
                            <li ref={sentinel} className="col-span-full flex justify-center py-3">
                                <Spinner className="size-6" />
                            </li>
                        )}
                    </motion.ul>
                </ScrollArea>
            )}
            <AnimatePresence>
                {group.length > 0 && (
                    <SelectionBar
                        tracks={group}
                        playlist={playlist}
                        onSelectAll={selection.selectAll}
                        onClear={selection.clear}
                    />
                )}
            </AnimatePresence>
        </section>
    )
}
