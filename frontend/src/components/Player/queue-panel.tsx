// Fila em painel lateral: o que está tocando, o que vem depois e as ouvidas há pouco.
import { GripVertical, X } from "lucide-react"
import { Reorder, useDragControls } from "motion/react"
import { Cover, EmptyRecord } from "@/components/shared/glyphs"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { type Track, useLibrary } from "@/hooks/library/use-library"
import { usePlayer } from "@/hooks/player/use-player"
import { plural } from "@/lib/format"
import type { QueueRowProps, QueueSheetProps, UpcomingRowProps } from "./types"

// shortcut: mostra só as próximas 100; virtualizar se alguém precisar ver além disso
const shown = 100

const rowClass = "group hover:bg-muted/60 flex items-center gap-1 rounded-md pr-1"

function QueueRow({ track, onPlay, onRemove }: QueueRowProps) {
    return (
        <>
            <button type="button" onClick={onPlay} className="flex min-w-0 flex-1 items-center gap-3 p-2 text-left">
                <Cover src={track.coverUrl} className="size-10" />
                <span className="min-w-0">
                    <span data-title className="block truncate text-sm font-medium">
                        {track.title}
                    </span>
                    <span className="text-muted-foreground block truncate text-xs">{track.artist}</span>
                </span>
            </button>
            {onRemove && (
                <Tip label="Tirar da fila">
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Tirar da fila"
                        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                        onClick={onRemove}
                    >
                        <X />
                    </Button>
                </Tip>
            )}
        </>
    )
}

// arrasta só pela alça: o resto da linha continua clicável
function UpcomingRow({ onStep, ...row }: UpcomingRowProps) {
    const controls = useDragControls()

    return (
        <Reorder.Item value={row.track.id} dragListener={false} dragControls={controls} className={rowClass}>
            <Tip label="Arraste ou use as setas">
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Mover ${row.track.title}`}
                    className="text-muted-foreground cursor-grab touch-none opacity-0 group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing"
                    onPointerDown={(e) => controls.start(e)}
                    onKeyDown={(e) => {
                        const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]
                        if (!step) return
                        e.preventDefault()
                        onStep(step)
                    }}
                >
                    <GripVertical />
                </Button>
            </Tip>
            <QueueRow {...row} />
        </Reorder.Item>
    )
}

export function QueueSheet({ open, onClose }: QueueSheetProps) {
    const { current, upcoming, recent, play, playQueued, removeFromQueue, setUpcoming, clearQueue, toggle } =
        usePlayer()
    const { tracks } = useLibrary()
    const byId = new Map(tracks.map((t) => [t.id, t]))
    const nextIds = upcoming.slice(0, shown)
    // apagadas saem da lista; a que está tocando já aparece na fila
    const heard = recent.flatMap((id) => (id === current?.id ? [] : (byId.get(id) ?? [])))

    const step = (at: number, by: number) => {
        const to = at + by
        if (to < 0 || to >= nextIds.length) return
        const ids = [...nextIds]
        ;[ids[at], ids[to]] = [ids[to], ids[at]]
        setUpcoming(ids)
    }

    return (
        <Sheet open={open} onOpenChange={(value) => !value && onClose()}>
            <SheetContent showCloseButton={false} className="gap-0">
                <SheetHeader className="flex-row items-start justify-between p-4 pb-2">
                    <div>
                        <SheetTitle className="text-base font-semibold tracking-tight">Fila</SheetTitle>
                        <SheetDescription>O que vem depois e o que você ouviu.</SheetDescription>
                    </div>
                    <Tip label="Fechar">
                        <Button variant="ghost" size="icon-sm" aria-label="Fechar" onClick={onClose}>
                            <X />
                        </Button>
                    </Tip>
                </SheetHeader>
                <Tabs defaultValue="queue" className="min-h-0 flex-1">
                    <TabsList className="mx-4">
                        <TabsTrigger value="queue">A seguir</TabsTrigger>
                        <TabsTrigger value="recent">Recentes</TabsTrigger>
                    </TabsList>
                    <TabsContent value="queue" className="flex min-h-0 flex-col">
                        {current ? (
                            <ScrollArea className="min-h-0 flex-1">
                                <div className="space-y-4 px-2 pb-4">
                                    <section>
                                        <h3 className="text-muted-foreground px-2 pb-1 text-xs">Tocando agora</h3>
                                        <ul>
                                            <li className={rowClass}>
                                                <QueueRow track={current} onPlay={toggle} />
                                            </li>
                                        </ul>
                                    </section>
                                    <section>
                                        <div className="flex items-center justify-between px-2 pb-1">
                                            <h3 className="text-muted-foreground text-xs">
                                                A seguir: {plural(upcoming.length, "música")}
                                            </h3>
                                            {upcoming.length > 0 && (
                                                <Button variant="ghost" size="sm" onClick={clearQueue}>
                                                    Limpar
                                                </Button>
                                            )}
                                        </div>
                                        <Reorder.Group axis="y" values={nextIds} onReorder={setUpcoming}>
                                            {nextIds.map((id, i) => (
                                                <UpcomingRow
                                                    key={id}
                                                    track={byId.get(id) as Track}
                                                    onPlay={() => playQueued(id)}
                                                    onRemove={() => removeFromQueue(id)}
                                                    onStep={(by) => step(i, by)}
                                                />
                                            ))}
                                        </Reorder.Group>
                                    </section>
                                </div>
                            </ScrollArea>
                        ) : (
                            <EmptyRecord title="Fila vazia" hint="Dê play numa música para montar a fila." />
                        )}
                    </TabsContent>
                    <TabsContent value="recent" className="flex min-h-0 flex-col">
                        {heard.length ? (
                            <ScrollArea className="min-h-0 flex-1">
                                <ul className="px-2 pb-4">
                                    {heard.map((t) => (
                                        <li key={t.id} className={rowClass}>
                                            <QueueRow
                                                track={t}
                                                onPlay={() =>
                                                    play(
                                                        t.id,
                                                        tracks.map((x) => x.id),
                                                    )
                                                }
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </ScrollArea>
                        ) : (
                            <EmptyRecord title="Nada por aqui ainda" hint="O que você ouvir aparece nesta aba." />
                        )}
                    </TabsContent>
                </Tabs>
            </SheetContent>
        </Sheet>
    )
}
