// Arrastar faixas: um contexto só, porque a lista e a barra lateral trocam itens entre si.
import {
    type CollisionDetection,
    closestCenter,
    DndContext,
    type DragEndEvent,
    DragOverlay,
    type Modifier,
    PointerSensor,
    pointerWithin,
    useSensor,
    useSensors,
} from "@dnd-kit/core"
import { arrayMove } from "@dnd-kit/sortable"
import { useQueryClient } from "@tanstack/react-query"
import type { library } from "@wails/go/models"
import { type ReactNode, useState } from "react"
import { Cover } from "@/components/shared/glyphs"
import { useAddToPlaylist } from "@/hooks/library/use-add-to-playlist"
import { libraryKey, useLibrary } from "@/hooks/library/use-library"
import { plural } from "@/lib/format"
import type { DragData } from "./types"

// a playlist sob o ponteiro ganha; senão a linha mais perto, mas só com o ponteiro sobre a lista
const collision: CollisionDetection = (args) => {
    const drop = pointerWithin(args).filter((hit) => String(hit.id).startsWith("playlist:"))
    if (drop.length) return drop
    const rows = args.droppableContainers.filter((c) => !String(c.id).startsWith("playlist:"))
    const x = args.pointerCoordinates?.x ?? 0
    const overList = rows.some((c) => x >= (args.droppableRects.get(c.id)?.left ?? Number.POSITIVE_INFINITY))
    if (!overList || !args.pointerCoordinates) return []
    // mede do ponteiro: o cartão que o segue não tem o tamanho nem o lugar da linha
    const { y } = args.pointerCoordinates
    const point = { left: x, right: x, top: y, bottom: y, width: 0, height: 0 }
    const hit = pointerWithin({ ...args, droppableContainers: rows })
    return hit.length ? hit : closestCenter({ ...args, collisionRect: point, droppableContainers: rows })
}

// o aviso padrão para leitor de tela é em inglês: o resultado já sai no toast
const silent = () => undefined
const announcements = { onDragStart: silent, onDragOver: silent, onDragEnd: silent, onDragCancel: silent }

// o cartão é pequeno: sem isto ficaria no canto da linha agarrada, longe do ponteiro
const toCursor: Modifier = ({ activatorEvent, activeNodeRect, transform }) => {
    if (!activatorEvent || !activeNodeRect) return transform
    const { clientX, clientY } = activatorEvent as PointerEvent
    return {
        ...transform,
        x: transform.x + clientX - activeNodeRect.left + 8,
        y: transform.y + clientY - activeNodeRect.top - 16,
    }
}

export function DragProvider({ children }: { children: ReactNode }) {
    const [dragged, setDragged] = useState<DragData | null>(null)
    const { playlists, setPlaylistTracks } = useLibrary()
    const add = useAddToPlaylist()
    const client = useQueryClient()
    // a folga mantém clique e duplo clique funcionando
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

    const drop = async ({ active, over }: DragEndEvent) => {
        setDragged(null)
        const data = active.data.current as DragData | undefined
        if (!data || !over) return
        const target = playlists.find((p) => `playlist:${p.id}` === over.id)
        if (target)
            return add(
                target,
                data.tracks.map((t) => t.id),
            )
        const list = playlists.find((p) => p.id === data.playlistId)
        if (!list || active.id === over.id) return
        const from = list.trackIds.indexOf(String(active.id))
        const to = list.trackIds.indexOf(String(over.id))
        if (from < 0 || to < 0) return
        const trackIds = arrayMove(list.trackIds, from, to)
        // a linha fica onde foi solta, sem esperar a gravação
        client.setQueryData<library.Library>(
            libraryKey,
            (old) =>
                old &&
                ({
                    ...old,
                    playlists: old.playlists.map((p) => (p.id === list.id ? { ...p, trackIds } : p)),
                } as library.Library),
        )
        if (!(await setPlaylistTracks(list.id, trackIds))) client.invalidateQueries({ queryKey: libraryKey })
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={collision}
            accessibility={{ announcements }}
            onDragStart={({ active }) => setDragged(active.data.current as DragData)}
            onDragCancel={() => setDragged(null)}
            onDragEnd={drop}
        >
            {children}
            <DragOverlay dropAnimation={null} modifiers={[toCursor]} style={{ width: "auto", height: "auto" }}>
                {dragged && (
                    <div className="bg-popover flex w-56 cursor-grabbing items-center gap-2 rounded-md border p-1.5 shadow-lg">
                        <Cover src={dragged.tracks[0].coverUrl} className="size-8" />
                        <span className="min-w-0 truncate text-xs">
                            {dragged.tracks.length > 1
                                ? plural(dragged.tracks.length, "música")
                                : dragged.tracks[0].title}
                        </span>
                    </div>
                )}
            </DragOverlay>
        </DndContext>
    )
}
