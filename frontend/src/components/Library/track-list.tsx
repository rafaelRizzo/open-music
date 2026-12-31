// Lista de faixas de qualquer tela: cabeçalho, filtro e tocar tudo.
import { rectSortingStrategy, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CircleArrowDown, CircleCheck, LocateFixed, MoreHorizontal, Play, Search, Shuffle } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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
import { type Track, useLibrary } from "@/hooks/library/use-library"
import { useRemoveFromPlaylist } from "@/hooks/library/use-remove-from-playlist"
import { useSelection } from "@/hooks/library/use-selection"
import { useTrackSort } from "@/hooks/library/use-track-sort"
import { useTrackView } from "@/hooks/library/use-track-view"
import { useCache } from "@/hooks/offline/use-cache"
import { usePlayer } from "@/hooks/player/use-player"
import { fold, plural } from "@/lib/format"
import { isMac } from "@/lib/platform"
import { sortTracks } from "@/lib/sort"
import { cn } from "@/lib/utils"
import { PlaylistCover } from "./playlist-cover"
import { SelectionBar } from "./selection-bar"
import { TrackCard } from "./track-card"
import { TrackHeader } from "./track-header"
import { TrackRow } from "./track-row"
import type { TrackListProps } from "./types"
import { ViewControls } from "./view-controls"

// constante: as linhas memorizadas comparam por identidade
const none: Track[] = []

// função estável que sempre chama a versão do último render
function useStable<A extends unknown[]>(fn: (...args: A) => void) {
    const ref = useRef(fn)
    ref.current = fn
    return useCallback((...args: A) => ref.current(...args), [])
}

// devolve o mesmo array enquanto as faixas forem as mesmas: as telas montam um a cada render
function useStableList(tracks: Track[]) {
    const ref = useRef(tracks)
    if (ref.current.length !== tracks.length || tracks.some((t, i) => t !== ref.current[i])) ref.current = tracks
    return ref.current
}

export function TrackList({ title, subtitle, tracks, emptyHint, playlist }: TrackListProps) {
    const player = usePlayer()
    const { status, cached, canDownload, isOffline, setOffline } = useCache()
    const [filter, setFilter] = useState("")
    const sectionRef = useRef<HTMLElement>(null)
    const filterRef = useRef<HTMLInputElement>(null)

    const term = fold(filter.trim())
    const { sort, toggleSort, clearSort } = useTrackSort()
    const { view, changeView } = useTrackView()
    const Item = view === "grid" ? TrackCard : TrackRow
    const source = useStableList(tracks)
    // a fila de reprodução segue a ordem que está na tela
    const visible = useMemo(() => {
        const matches = term ? source.filter((t) => fold(`${t.title} ${t.artist} ${t.album}`).includes(term)) : source
        return sortTracks(matches, sort)
    }, [source, term, sort])
    const ids = useMemo(() => visible.map((t) => t.id), [visible])
    const byId = useMemo(() => new Map(visible.map((t) => [t.id, t])), [visible])
    const resetKey = `${term}|${sort?.key}|${sort?.desc}`
    const { count, hasMore, sentinel, reveal } = useInfiniteScroll(visible.length, resetKey)
    const { choosePlaylistCover } = useLibrary()
    const removeFrom = useRemoveFromPlaylist()
    const open = useDialogs()
    const shownIds = useMemo(() => ids.slice(0, count), [ids, count])
    const pick = (chosen: string[]) => chosen.flatMap((id) => byId.get(id) ?? [])
    const selection = useSelection(ids, sectionRef, (chosen, shift) => {
        // numa playlist, Delete só tira dela; apagar da biblioteca pede Shift
        if (playlist && !shift) removeFrom(playlist, chosen)
        else open({ kind: "deleteTracks", tracks: pick(chosen) })
    })
    const chosen = selection.selected.join()
    // biome-ignore lint/correctness/useExhaustiveDependencies: a chave resume a seleção
    const group = useMemo(() => (chosen ? pick(selection.selected) : none), [chosen, byId])
    const ordered = !term && !sort

    const onPlay = useStable((id: string) => player.play(id, ids))
    const onSelect = useStable(selection.toggle)
    // Ctrl+F (Cmd+F) vai para o filtro
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!(isMac ? e.metaKey : e.ctrlKey) || e.key.toLowerCase() !== "f") return
            const box = sectionRef.current
            if (!box?.checkVisibility() || box.closest("[inert]")) return
            e.preventDefault()
            filterRef.current?.select()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [])

    const playingAt = player.current ? ids.indexOf(player.current.id) : -1
    const [locate, setLocate] = useState("")
    // roda depois de a página da faixa entrar na lista
    useEffect(() => {
        if (!locate) return
        const row = sectionRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(locate)}"]`)
        const box = row?.closest("[data-slot=scroll-area-viewport]")
        if (!row || !box) return
        // só a lista rola: scrollIntoView moveria também os painéis em volta
        const offset = row.getBoundingClientRect().top - box.getBoundingClientRect().top
        box.scrollTo({ top: box.scrollTop + offset - (box.clientHeight - row.offsetHeight) / 2 })
        setLocate("")
    }, [locate])

    const offline = !!playlist && isOffline(playlist.id)
    const downloading = offline && !!status && status.done < status.total

    return (
        <section ref={sectionRef} className="relative flex min-h-0 flex-1 flex-col">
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
                    {playingAt >= 0 && (
                        <Tip label="Ir para a música tocando">
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Ir para a música tocando"
                                onClick={() => {
                                    reveal(playingAt + 1)
                                    setLocate(ids[playingAt])
                                }}
                            >
                                <LocateFixed />
                            </Button>
                        </Tip>
                    )}
                    <div className="relative">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2" />
                        <TextInput
                            ref={filterRef}
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key !== "Escape") return
                                setFilter("")
                                e.currentTarget.blur()
                            }}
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
                                    className="group/offline"
                                    onClick={() =>
                                        offline
                                            ? open({ kind: "removeDownload", playlist })
                                            : setOffline(playlist.id, true)
                                    }
                                >
                                    {downloading ? (
                                        <Spinner className="size-3.5" />
                                    ) : offline ? (
                                        <CircleCheck data-icon="inline-start" />
                                    ) : (
                                        <CircleArrowDown data-icon="inline-start" />
                                    )}
                                    {offline ? (
                                        <>
                                            <span className="group-hover/offline:hidden">Offline</span>
                                            <span className="hidden group-hover/offline:inline">Remover</span>
                                        </>
                                    ) : (
                                        "Baixar"
                                    )}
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
                    <SortableContext
                        items={shownIds}
                        strategy={view === "grid" ? rectSortingStrategy : verticalListSortingStrategy}
                    >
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
                            {visible.slice(0, count).map((t, i) => {
                                const active = player.current?.id === t.id
                                return (
                                    <Item
                                        key={t.id}
                                        track={t}
                                        position={i}
                                        cached={cached.has(t.id)}
                                        playlist={playlist}
                                        active={active}
                                        playing={active && player.playing}
                                        selected={selection.selected.includes(t.id)}
                                        group={group}
                                        ordered={ordered}
                                        onPlay={onPlay}
                                        onSelect={onSelect}
                                    />
                                )
                            })}
                            {hasMore && (
                                <li ref={sentinel} className="col-span-full flex justify-center py-3">
                                    <Spinner className="size-6" />
                                </li>
                            )}
                        </motion.ul>
                    </SortableContext>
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
