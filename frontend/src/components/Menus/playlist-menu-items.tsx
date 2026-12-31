// Ações de uma playlist.
import { CircleArrowDown, CircleX, FolderDown, ImageOff, ImagePlus, Pencil, Play, Shuffle, Trash2 } from "lucide-react"
import { useLibrary } from "@/hooks/library/use-library"
import { useCache } from "@/hooks/offline/use-cache"
import { usePlayer } from "@/hooks/player/use-player"
import { exportToFolder } from "@/lib/export"
import { useDialogs } from "./dialogs-context"
import type { PlaylistMenuItemsProps } from "./types"

export function PlaylistMenuItems({ menu, playlist }: PlaylistMenuItemsProps) {
    const player = usePlayer()
    const { canDownload, isOffline, setOffline } = useCache()
    const open = useDialogs()
    const { choosePlaylistCover, removePlaylistCover } = useLibrary()
    const offline = isOffline(playlist.id)
    const empty = playlist.trackIds.length === 0
    const { Item, Separator } = menu

    return (
        <>
            <Item disabled={empty} onClick={() => player.playList(playlist.trackIds, false)}>
                <Play /> Tocar
            </Item>
            <Item disabled={empty} onClick={() => player.playList(playlist.trackIds, true)}>
                <Shuffle /> Tocar aleatório
            </Item>
            {canDownload && (
                <Item
                    onClick={() =>
                        offline ? open({ kind: "removeDownload", playlist }) : setOffline(playlist.id, true)
                    }
                >
                    {offline ? <CircleX /> : <CircleArrowDown />}
                    {offline ? "Remover download" : "Baixar para offline"}
                </Item>
            )}
            <Item disabled={empty} onClick={() => exportToFolder(playlist.id)}>
                <FolderDown /> Salvar em pasta
            </Item>
            <Separator />
            <Item onClick={() => open({ kind: "renamePlaylist", playlist })}>
                <Pencil /> Renomear
            </Item>
            <Item onClick={() => choosePlaylistCover(playlist.id)}>
                <ImagePlus /> Escolher foto
            </Item>
            {!!playlist.cover && (
                <Item onClick={() => removePlaylistCover(playlist.id)}>
                    <ImageOff /> Remover foto
                </Item>
            )}
            <Item variant="destructive" onClick={() => open({ kind: "deletePlaylist", playlist })}>
                <Trash2 /> Apagar playlist
            </Item>
        </>
    )
}
