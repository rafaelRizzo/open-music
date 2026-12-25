import { createFileRoute } from "@tanstack/react-router"
import { TrackList } from "@/components/Library/track-list"
import { EmptyRecord } from "@/components/shared/glyphs"
import { useLibrary } from "@/hooks/library/use-library"

export const Route = createFileRoute("/playlists/$id")({ component: PlaylistPage })

function PlaylistPage() {
    const { id } = Route.useParams()
    const { tracks, playlists } = useLibrary()
    const playlist = playlists.find((p) => p.id === id)

    if (!playlist) return <EmptyRecord title="Playlist não encontrada" hint="Escolha outra na barra lateral." />

    const byId = new Map(tracks.map((t) => [t.id, t]))

    return (
        <TrackList
            key={playlist.id}
            title={playlist.name}
            playlist={playlist}
            tracks={playlist.trackIds.flatMap((t) => byId.get(t) ?? [])}
            emptyHint="Clique com o botão direito numa música e escolha Adicionar à playlist."
        />
    )
}
