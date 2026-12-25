import { createFileRoute, Link } from "@tanstack/react-router"
import { Play, Shuffle } from "lucide-react"
import { motion } from "motion/react"
import { Cover, EmptyRecord } from "@/components/shared/glyphs"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { type Track, useLibrary } from "@/hooks/library/use-library"
import { usePlayer } from "@/hooks/player/use-player"

export const Route = createFileRoute("/albums/")({ component: AlbumsPage })

function AlbumsPage() {
    const { tracks } = useLibrary()
    const player = usePlayer()
    const albums = [
        ...Map.groupBy(
            tracks.filter((t) => t.album),
            (t: Track) => t.album,
        ),
    ].sort(([a], [b]) => a.localeCompare(b))

    if (!albums.length)
        return <EmptyRecord title="Nenhum álbum ainda" hint="Adicione o álbum em Editar informações de uma música." />

    return (
        <ScrollArea className="min-h-0 flex-1">
            <section className="p-6">
                <h1 className="pb-4 text-3xl font-semibold tracking-tighter">Álbuns</h1>
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-5">
                    {albums.map(([name, list]) => (
                        <ContextMenu key={name}>
                            <ContextMenuTrigger render={<motion.li whileHover={{ y: -3 }} />}>
                                <Link
                                    to="/albums/$name"
                                    params={{ name }}
                                    className="focus-visible:bg-muted block rounded-md outline-none"
                                >
                                    <Cover src={list.find((t) => t.coverUrl)?.coverUrl} className="w-full" />
                                    <p className="truncate pt-2 text-sm font-medium">{name}</p>
                                    <p className="text-muted-foreground truncate text-xs">{list[0].artist}</p>
                                </Link>
                            </ContextMenuTrigger>
                            <ContextMenuContent className="w-auto min-w-52">
                                <ContextMenuItem
                                    onClick={() =>
                                        player.playList(
                                            list.map((t) => t.id),
                                            false,
                                        )
                                    }
                                >
                                    <Play /> Tocar álbum
                                </ContextMenuItem>
                                <ContextMenuItem
                                    onClick={() =>
                                        player.playList(
                                            list.map((t) => t.id),
                                            true,
                                        )
                                    }
                                >
                                    <Shuffle /> Tocar aleatório
                                </ContextMenuItem>
                            </ContextMenuContent>
                        </ContextMenu>
                    ))}
                </ul>
            </section>
        </ScrollArea>
    )
}
