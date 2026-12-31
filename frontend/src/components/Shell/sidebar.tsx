// Navegação lateral e playlists.

import { useDroppable } from "@dnd-kit/core"
import { Link, useLocation } from "@tanstack/react-router"
import { CircleArrowDown, CircleArrowUp, Disc3, Heart, Library, Plus, Settings } from "lucide-react"
import { motion } from "motion/react"
import type { ReactElement } from "react"
import { PlaylistCover } from "@/components/Library/playlist-cover"
import { useDialogs } from "@/components/Menus/dialogs-context"
import { contextParts } from "@/components/Menus/menu-parts"
import { PlaylistMenuItems } from "@/components/Menus/playlist-menu-items"
import { Spinner } from "@/components/shared/glyphs"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/components/ui/context-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useLibrary } from "@/hooks/library/use-library"
import { useCache } from "@/hooks/offline/use-cache"
import { usePlayer } from "@/hooks/player/use-player"
import { useUpdate } from "@/hooks/update/use-update"
import { cn } from "@/lib/utils"
import type { PlaylistDropProps, SidebarProps } from "./types"

// conteúdo em z-10 e destaque em z-0, sem isolate: no meio do deslize ele não cobre o item vizinho
const linkClass =
    "relative flex [&>:not([data-pill])]:z-10 items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground text-xs outline-none transition-colors hover:text-foreground focus-visible:bg-muted data-popup-open:text-foreground data-[status=active]:text-foreground"

// um só layoutId na barra: ao trocar de item, o destaque desliza do antigo para o novo
const activePill = (
    <motion.span
        data-pill
        layoutId="sidebar-active"
        className="bg-muted absolute inset-0 z-0"
        style={{ borderRadius: 8 }}
        transition={{ type: "spring", stiffness: 500, damping: 38 }}
    />
)

const pages = [
    { to: "/", label: "Biblioteca", Icon: Library },
    { to: "/favorites", label: "Favoritas", Icon: Heart },
    { to: "/albums", label: "Álbuns", Icon: Disc3 },
] as const

// alvo para soltar faixas arrastadas da lista
function PlaylistDrop({ id, children }: PlaylistDropProps) {
    const { setNodeRef, isOver } = useDroppable({ id: `playlist:${id}` })

    return (
        <div ref={setNodeRef} className={cn("rounded-md", isOver && "bg-primary/15 ring-primary ring-2 ring-inset")}>
            {children}
        </div>
    )
}

export function Sidebar({ compact, onNavigate }: SidebarProps) {
    const { playlists } = useLibrary()
    const { isOffline } = useCache()
    const open = useDialogs()
    const player = usePlayer()
    const update = useUpdate()
    const path = useLocation({ select: (l) => l.pathname })
    const link = cn(linkClass, compact && "justify-center px-0")
    // recolhida, o nome sai da tela e vira dica
    const hint = (label: string, element: ReactElement) =>
        compact ? (
            <Tip key={label} label={label} side="right">
                {element}
            </Tip>
        ) : (
            element
        )
    const text = (label: string) => <span className={cn("min-w-0 truncate", compact && "sr-only")}>{label}</span>

    return (
        // biome-ignore lint/a11y/useKeyWithClickEvents: só observa o clique dos links, que já respondem ao teclado
        <nav
            onClick={(e) => (e.target as HTMLElement).closest("a") && onNavigate()}
            className="panel flex h-full w-full flex-col gap-0.5 p-2"
        >
            {pages.map(({ to, label, Icon }) =>
                hint(
                    label,
                    <Link key={to} to={to} draggable={false} className={link}>
                        {(to === "/" ? path === to : path.startsWith(to)) && activePill}
                        <Icon className="size-4 shrink-0" /> {text(label)}
                    </Link>,
                ),
            )}

            <div
                className={cn(
                    "flex items-center pt-5 pb-1",
                    compact ? "justify-center" : "justify-between pr-0.5 pl-2",
                )}
            >
                {!compact && <span className="text-muted-foreground text-xs">Playlists</span>}
                <Tip label="Nova playlist" side={compact ? "right" : "top"}>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Nova playlist"
                        onClick={() => open({ kind: "newPlaylist" })}
                    >
                        <Plus />
                    </Button>
                </Tip>
            </div>
            <ScrollArea className="min-h-0 flex-1">
                <div className="flex flex-col gap-0.5">
                    {playlists.map((p) => (
                        <PlaylistDrop key={p.id} id={p.id}>
                            <ContextMenu>
                                {hint(
                                    p.name,
                                    <ContextMenuTrigger
                                        render={
                                            <Link
                                                to="/playlists/$id"
                                                params={{ id: p.id }}
                                                draggable={false}
                                                className={link}
                                                // duplo clique toca do começo, como o "Tocar" do menu
                                                onDoubleClick={() => player.playList(p.trackIds, false)}
                                            />
                                        }
                                    >
                                        {path === `/playlists/${p.id}` && activePill}
                                        <PlaylistCover playlist={p} className="size-5 shrink-0 rounded-sm" />
                                        {text(p.name)}
                                        {isOffline(p.id) && !compact && (
                                            <CircleArrowDown
                                                className="ml-auto size-3 shrink-0"
                                                aria-label="Disponível offline"
                                            />
                                        )}
                                    </ContextMenuTrigger>,
                                )}
                                <ContextMenuContent className="w-auto max-w-80 min-w-60">
                                    <PlaylistMenuItems menu={contextParts} playlist={p} />
                                </ContextMenuContent>
                            </ContextMenu>
                        </PlaylistDrop>
                    ))}
                </div>
            </ScrollArea>

            {update.status?.available &&
                hint(
                    "Atualizar o app",
                    <button type="button" className={link} disabled={update.installing} onClick={update.apply}>
                        {update.installing ? (
                            <Spinner className="size-4 shrink-0" />
                        ) : (
                            <CircleArrowUp className="size-4 shrink-0" />
                        )}
                        {text(update.installing ? "Atualizando" : `Atualizar para ${update.status.latest}`)}
                    </button>,
                )}

            {hint(
                "Configurações",
                <Link to="/settings" draggable={false} className={link}>
                    {path.startsWith("/settings") && activePill}
                    <Settings className="size-4 shrink-0" /> {text("Configurações")}
                </Link>,
            )}
        </nav>
    )
}
