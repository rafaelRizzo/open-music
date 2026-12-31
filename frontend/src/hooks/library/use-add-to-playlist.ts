// Pôr faixas numa playlist, com aviso: menus e arrastar usam o mesmo caminho.
import { toast } from "sonner"
import { unpick } from "@/lib/selection"
import { type Playlist, useLibrary } from "./use-library"

export function useAddToPlaylist() {
    const { setPlaylistTracks } = useLibrary()

    return async (playlist: Playlist, ids: string[]) => {
        const missing = ids.filter((id) => !playlist.trackIds.includes(id))
        if (!missing.length) return void toast(`Já está em ${playlist.name}`)
        if (!(await setPlaylistTracks(playlist.id, [...playlist.trackIds, ...missing]))) return
        unpick(ids)
        toast.success(`Adicionada a ${playlist.name}`)
    }
}
