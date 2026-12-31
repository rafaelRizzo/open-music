// Destinos para uma ou várias faixas: playlist nova ou uma das existentes.
import { Check, Plus } from "lucide-react"
import { useAddToPlaylist } from "@/hooks/library/use-add-to-playlist"
import { useLibrary } from "@/hooks/library/use-library"
import { useDialogs } from "./dialogs-context"
import type { PlaylistPickItemsProps } from "./types"

export function PlaylistPickItems({ menu: { Item, Separator }, tracks }: PlaylistPickItemsProps) {
    const { playlists } = useLibrary()
    const add = useAddToPlaylist()
    const open = useDialogs()

    return (
        <>
            <Item onClick={() => open({ kind: "newPlaylist", tracks })}>
                <Plus /> Nova playlist
            </Item>
            {playlists.length > 0 && <Separator />}
            {playlists.map((p) => {
                const missing = tracks.map((t) => t.id).filter((id) => !p.trackIds.includes(id))
                return (
                    <Item key={p.id} disabled={!missing.length} onClick={() => add(p, missing)}>
                        {/* marcada: já está lá */}
                        {!missing.length && <Check />}
                        {p.name}
                    </Item>
                )
            })}
        </>
    )
}
