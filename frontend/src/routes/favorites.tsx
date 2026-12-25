import { createFileRoute } from "@tanstack/react-router"
import { TrackList } from "@/components/Library/track-list"
import { useLibrary } from "@/hooks/library/use-library"

export const Route = createFileRoute("/favorites")({ component: FavoritesPage })

function FavoritesPage() {
    const { tracks } = useLibrary()
    return (
        <TrackList
            title="Favoritas"
            tracks={tracks.filter((t) => t.favorite)}
            emptyHint="Toque no coração de uma música para guardar aqui."
        />
    )
}
