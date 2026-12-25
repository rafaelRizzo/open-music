// Ações de uma faixa.
import {
    ArrowDown,
    ArrowUp,
    Heart,
    ImagePlus,
    ListEnd,
    ListMinus,
    ListPlus,
    ListStart,
    Pencil,
    Play,
    Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { useLibrary } from "@/hooks/library/use-library"
import { usePlayer } from "@/hooks/player/use-player"
import { useDialogs } from "./dialogs-context"
import { PlaylistPickItems } from "./playlist-pick-items"
import type { TrackMenuItemsProps } from "./types"

export function TrackMenuItems({ menu, track, playlist }: TrackMenuItemsProps) {
    const { tracks, setPlaylistTracks, toggleFavorite, chooseTrackCover } = useLibrary()
    const player = usePlayer()
    const open = useDialogs()
    const index = playlist?.trackIds.indexOf(track.id) ?? -1
    const { Item, Separator, Sub, SubTrigger, SubContent } = menu

    const move = (step: number) => {
        if (!playlist) return
        const ids = [...playlist.trackIds]
        ;[ids[index], ids[index + step]] = [ids[index + step], ids[index]]
        setPlaylistTracks(playlist.id, ids)
    }

    return (
        <>
            <Item onClick={() => player.play(track.id, playlist?.trackIds ?? tracks.map((t) => t.id))}>
                <Play /> Tocar
            </Item>
            <Item onClick={() => player.playNext(track.id)}>
                <ListStart /> Tocar a seguir
            </Item>
            <Item
                onClick={() => {
                    player.addToQueue(track.id)
                    toast.success("Adicionada à fila")
                }}
            >
                <ListEnd /> Adicionar à fila
            </Item>
            <Item onClick={() => toggleFavorite(track.id)}>
                <Heart /> {track.favorite ? "Desfavoritar" : "Favoritar"}
            </Item>
            <Sub>
                <SubTrigger>
                    <ListPlus /> Adicionar à playlist
                </SubTrigger>
                <SubContent>
                    <PlaylistPickItems menu={menu} tracks={[track]} />
                </SubContent>
            </Sub>
            {playlist && (
                <>
                    <Separator />
                    <Item disabled={index <= 0} onClick={() => move(-1)}>
                        <ArrowUp /> Mover para cima
                    </Item>
                    <Item disabled={index >= playlist.trackIds.length - 1} onClick={() => move(1)}>
                        <ArrowDown /> Mover para baixo
                    </Item>
                    <Item
                        onClick={() =>
                            setPlaylistTracks(
                                playlist.id,
                                playlist.trackIds.filter((id) => id !== track.id),
                            )
                        }
                    >
                        <ListMinus /> Remover da playlist
                    </Item>
                </>
            )}
            <Separator />
            <Item onClick={() => open({ kind: "editTrack", track })}>
                <Pencil /> Editar informações
            </Item>
            <Item onClick={() => chooseTrackCover(track.id)}>
                <ImagePlus /> Trocar capa
            </Item>
            <Item variant="destructive" onClick={() => open({ kind: "deleteTracks", tracks: [track] })}>
                <Trash2 /> Apagar música
            </Item>
        </>
    )
}
