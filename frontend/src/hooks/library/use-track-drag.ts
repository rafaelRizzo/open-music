// Arrastar uma faixa: para uma playlist da barra ou, na ordem original, para outra posição.
import { useSortable } from "@dnd-kit/sortable"
import type { TrackRowProps } from "@/components/Library/types"

export function useTrackDrag({ track, selected, group, playlist, ordered }: TrackRowProps) {
    const movable = !!playlist && ordered && !group.length
    const { setNodeRef, listeners, transform, isDragging, isSorting } = useSortable({
        id: track.id,
        // arrastar uma marcada leva todas
        data: { tracks: selected ? group : [track], playlistId: movable ? playlist.id : undefined },
        disabled: { droppable: !movable },
    })

    return {
        ref: setNodeRef,
        listeners,
        isDragging,
        // translate, e não transform: o transform já é da animação de entrada do motion
        style: {
            translate: transform ? `${transform.x}px ${transform.y}px` : undefined,
            transition: isSorting ? "translate 200ms ease" : undefined,
        },
    }
}
