import type { Playlist, Track } from "@/hooks/library/use-library"
import type { TrackView } from "@/hooks/library/use-track-view"
import type { Sort, SortKey } from "@/lib/sort"

export type TrackListProps = {
    title: string
    subtitle?: string
    tracks: Track[]
    emptyHint: string
    // presente quando a lista é uma playlist: habilita remover, reordenar e baixar
    playlist?: Playlist
}

// a linha é memorizada: nada aqui pode mudar de identidade a cada render
export type TrackRowProps = {
    track: Track
    position: number
    cached: boolean
    playlist?: Playlist
    active: boolean
    playing: boolean
    selected: boolean
    // todas as marcadas: vazio = modo normal
    group: Track[]
    // lista na ordem da playlist, sem filtro: dá para mover
    ordered: boolean
    onPlay: (id: string) => void
    onSelect: (id: string, range: boolean) => void
}

// o que viaja no arraste; playlistId só quando dá para reordenar
export type DragData = { tracks: Track[]; playlistId?: string }

export type SelectionBarProps = {
    tracks: Track[]
    playlist?: Playlist
    onSelectAll: () => void
    onClear: () => void
}

export type TrackEditDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    track: Track | null
}

export type PlaylistCoverProps = { playlist: Playlist; className?: string }

export type TrackHeaderProps = { sort: Sort; onSort: (key: SortKey) => void; onClear: () => void }

export type ViewControlsProps = TrackHeaderProps & { view: TrackView; onView: (view: TrackView) => void }
