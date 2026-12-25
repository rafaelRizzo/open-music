// Ações sobre várias faixas, usadas pela barra de seleção e pelos menus.
import { useDialogs } from "@/components/Menus/dialogs-context"
import { type Playlist, type Track, useLibrary } from "./use-library"

export function useBulkActions(tracks: Track[], playlist?: Playlist) {
    const { setFavorite, setPlaylistTracks } = useLibrary()
    const open = useDialogs()
    const ids = tracks.map((t) => t.id)
    const allFavorite = tracks.every((t) => t.favorite)

    return {
        allFavorite,
        favorite: () => setFavorite(ids, !allFavorite),
        remove: () =>
            playlist &&
            setPlaylistTracks(
                playlist.id,
                playlist.trackIds.filter((id) => !ids.includes(id)),
            ),
        destroy: () => open({ kind: "deleteTracks", tracks }),
    }
}
