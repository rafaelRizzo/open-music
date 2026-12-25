// Capa da playlist: a foto escolhida ou, sem ela, a da primeira faixa que tiver capa.
import { Cover } from "@/components/shared/glyphs"
import { type Playlist, useLibrary } from "@/hooks/library/use-library"
import type { PlaylistCoverProps } from "./types"

const usePlaylistCover = (playlist: Playlist) => {
    const { tracks } = useLibrary()
    if (playlist.coverUrl) return playlist.coverUrl
    for (const id of playlist.trackIds) {
        const url = tracks.find((t) => t.id === id)?.coverUrl
        if (url) return url
    }
}

export function PlaylistCover({ playlist, className }: PlaylistCoverProps) {
    return <Cover src={usePlaylistCover(playlist)} className={className} />
}
