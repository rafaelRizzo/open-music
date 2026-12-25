// Destinos para uma ou várias faixas: playlist nova ou uma das existentes.
import { Plus } from "lucide-react"
import { useLibrary } from "@/hooks/library/use-library"
import { unpick } from "@/lib/selection"
import { useDialogs } from "./dialogs-context"
import type { PlaylistPickItemsProps } from "./types"

export function PlaylistPickItems({ menu: { Item, Separator }, tracks }: PlaylistPickItemsProps) {
    const { playlists, setPlaylistTracks } = useLibrary()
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
                    <Item
                        key={p.id}
                        disabled={!missing.length}
                        onClick={async () => {
                            if (await setPlaylistTracks(p.id, [...p.trackIds, ...missing]))
                                unpick(tracks.map((t) => t.id))
                        }}
                    >
                        {p.name}
                    </Item>
                )
            })}
        </>
    )
}
