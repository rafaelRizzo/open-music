import { createFileRoute } from "@tanstack/react-router"
import { TrackList } from "@/components/Library/track-list"
import { useLibrary } from "@/hooks/library/use-library"

export const Route = createFileRoute("/artists/$name")({ component: ArtistPage })

function ArtistPage() {
    const { name } = Route.useParams()
    const { tracks } = useLibrary()
    return (
        <TrackList
            key={name}
            title={name}
            tracks={tracks.filter((t) => t.artist === name)}
            emptyHint="Não há mais músicas deste artista."
        />
    )
}
