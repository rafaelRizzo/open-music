import { createFileRoute } from "@tanstack/react-router"
import { TrackList } from "@/components/Library/track-list"
import { useLibrary } from "@/hooks/library/use-library"

export const Route = createFileRoute("/albums/$name")({ component: AlbumPage })

function AlbumPage() {
    const { name } = Route.useParams()
    const { tracks } = useLibrary()
    const list = tracks.filter((t) => t.album === name)
    return <TrackList title={name} subtitle={list[0]?.artist} tracks={list} emptyHint="Este álbum ficou sem músicas." />
}
