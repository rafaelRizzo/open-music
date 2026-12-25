import { createFileRoute } from "@tanstack/react-router"
import { TrackList } from "@/components/Library/track-list"
import { useLibrary } from "@/hooks/library/use-library"

export const Route = createFileRoute("/")({ component: LibraryPage })

function LibraryPage() {
    const { tracks } = useLibrary()
    return <TrackList title="Biblioteca" tracks={tracks} emptyHint="Cole um link do YouTube no campo acima." />
}
