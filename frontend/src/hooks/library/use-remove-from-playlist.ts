// Tirar da playlist, com aviso e "Desfazer".
import { toast } from "sonner"
import { plural } from "@/lib/format"
import { type Playlist, useLibrary } from "./use-library"

export function useRemoveFromPlaylist() {
    const { setPlaylistTracks } = useLibrary()

    return async (playlist: Playlist, ids: string[]) => {
        const before = playlist.trackIds
        const gone = new Set(ids)
        const after = before.filter((id) => !gone.has(id))
        if (!(await setPlaylistTracks(playlist.id, after))) return
        toast.success(`${plural(before.length - after.length, "música")} fora da playlist`, {
            duration: 6000,
            action: { label: "Desfazer", onClick: () => setPlaylistTracks(playlist.id, before) },
        })
    }
}
