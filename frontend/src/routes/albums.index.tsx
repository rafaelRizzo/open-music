import { createFileRoute, Link } from "@tanstack/react-router"
import { Play, Search, Shuffle } from "lucide-react"
import { motion } from "motion/react"
import { useState } from "react"
import { TextInput } from "@/components/shared/form/text-input"
import { Cover, EmptyRecord } from "@/components/shared/glyphs"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { type Track, useLibrary } from "@/hooks/library/use-library"
import { usePlayer } from "@/hooks/player/use-player"
import { fold } from "@/lib/format"

export const Route = createFileRoute("/albums/")({ component: AlbumsPage })

function AlbumsPage() {
    const { tracks } = useLibrary()
    const player = usePlayer()
    const [filter, setFilter] = useState("")
    const term = fold(filter.trim())
    const albums = [
        ...Map.groupBy(
            tracks.filter((t) => t.album),
            (t: Track) => t.album,
        ),
    ].sort(([a], [b]) => a.localeCompare(b))

    if (!albums.length)
        return <EmptyRecord title="Nenhum álbum ainda" hint="Adicione o álbum em Editar informações de uma música." />

    const shown = albums.filter(([name, list]) => fold(`${name} ${list[0].artist}`).includes(term))

    return (
        <ScrollArea className="min-h-0 flex-1">
            <section className="p-6">
                <header className="flex items-end justify-between gap-3 pb-4">
                    <h1 className="text-3xl font-semibold tracking-tighter">Álbuns</h1>
                    <div className="relative">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2" />
                        <TextInput
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            onKeyDown={(e) => e.key === "Escape" && setFilter("")}
                            placeholder="Filtrar"
                            aria-label="Filtrar álbuns"
                            className="w-40 pl-7"
                        />
                    </div>
                </header>
                {!shown.length && <EmptyRecord title="Nenhum resultado" hint="Tente outro álbum ou artista." />}
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-5">
                    {shown.map(([name, list]) => {
                        const play = (random: boolean) =>
                            player.playList(
                                list.map((t) => t.id),
                                random,
                            )
                        return (
                            <ContextMenu key={name}>
                                <ContextMenuTrigger
                                    render={<motion.li whileHover={{ y: -3 }} className="group relative" />}
                                >
                                    <Link
                                        to="/albums/$name"
                                        params={{ name }}
                                        className="focus-visible:bg-muted block rounded-md outline-none"
                                    >
                                        <Cover src={list.find((t) => t.coverUrl)?.coverUrl} className="w-full" />
                                        <p className="truncate pt-2 text-sm font-medium">{name}</p>
                                        <p className="text-muted-foreground truncate text-xs">{list[0].artist}</p>
                                    </Link>
                                    {/* quadrado do tamanho da capa, para o botão ficar no canto dela */}
                                    <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
                                        <Tip label="Tocar álbum">
                                            <Button
                                                size="icon-lg"
                                                aria-label={`Tocar ${name}`}
                                                onClick={() => play(false)}
                                                className="pointer-events-auto absolute right-2 bottom-2 rounded-full opacity-0 shadow-lg group-hover:opacity-100 focus-visible:opacity-100"
                                            >
                                                <Play className="fill-current" />
                                            </Button>
                                        </Tip>
                                    </div>
                                </ContextMenuTrigger>
                                <ContextMenuContent className="w-auto min-w-52">
                                    <ContextMenuItem onClick={() => play(false)}>
                                        <Play /> Tocar álbum
                                    </ContextMenuItem>
                                    <ContextMenuItem onClick={() => play(true)}>
                                        <Shuffle /> Tocar aleatório
                                    </ContextMenuItem>
                                </ContextMenuContent>
                            </ContextMenu>
                        )
                    })}
                </ul>
            </section>
        </ScrollArea>
    )
}
