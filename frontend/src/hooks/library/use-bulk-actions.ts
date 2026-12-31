// Ações sobre várias faixas, usadas pela barra de seleção e pelos menus.
import { useDialogs } from "@/components/Menus/dialogs-context"
import { type Playlist, type Track, useLibrary } from "./use-library"
import { useRemoveFromPlaylist } from "./use-remove-from-playlist"

export function useBulkActions(tracks: Track[], playlist?: Playlist) {
    const { setFavorite } = useLibrary()
    const removeFrom = useRemoveFromPlaylist()
    const open = useDialogs()
    const ids = tracks.map((t) => t.id)
    const allFavorite = tracks.every((t) => t.favorite)

    return {
        allFavorite,
        favorite: () => setFavorite(ids, !allFavorite),
        remove: () => playlist && removeFrom(playlist, ids),
        destroy: () => open({ kind: "deleteTracks", tracks }),
    }
}
