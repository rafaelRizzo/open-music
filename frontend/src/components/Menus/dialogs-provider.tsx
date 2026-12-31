// Todos os diálogos de faixa e playlist num lugar só.
import { useNavigate, useRouterState } from "@tanstack/react-router"
import { type ReactNode, useState } from "react"
import { TrackEditDialog } from "@/components/Library/track-edit-dialog"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import { useLibrary } from "@/hooks/library/use-library"
import { useCache } from "@/hooks/offline/use-cache"
import { type DialogRequest, DialogsContext } from "./dialogs-context"
import { PlaylistDialog } from "./playlist-dialog"

export function DialogsProvider({ children }: { children: ReactNode }) {
    const { deleteTracks, deletePlaylist } = useLibrary()
    const { setOffline } = useCache()
    const navigate = useNavigate()
    const path = useRouterState({ select: (s) => s.location.pathname })
    // o pedido fica guardado ao fechar, para o diálogo não esvaziar durante a animação
    const [request, setRequest] = useState<DialogRequest | null>(null)
    const [open, setOpen] = useState(false)

    const show = (next: DialogRequest) => {
        setRequest(next)
        setOpen(true)
    }
    const kind = open ? request?.kind : undefined
    const track = request && "track" in request ? request.track : null
    const tracks = request && "tracks" in request ? (request.tracks ?? []) : []
    const one = tracks.length === 1 ? tracks[0] : null
    const playlist = request && "playlist" in request ? request.playlist : null

    return (
        <DialogsContext value={show}>
            {children}
            <TrackEditDialog open={kind === "editTrack"} onOpenChange={setOpen} track={track} />
            <PlaylistDialog
                open={kind === "newPlaylist" || kind === "renamePlaylist"}
                onOpenChange={setOpen}
                playlist={playlist}
                tracks={tracks}
            />
            <ConfirmDeleteDialog
                open={kind === "deleteTracks"}
                onOpenChange={setOpen}
                title={one ? "Apagar música?" : `Apagar ${tracks.length} músicas?`}
                description={`${one ? `"${one.title}" sai` : "Elas saem"} da biblioteca e das playlists.\nNão dá para desfazer.`}
                onConfirm={() => deleteTracks(tracks.map((t) => t.id))}
            />
            <ConfirmDeleteDialog
                open={kind === "removeDownload"}
                onOpenChange={setOpen}
                title="Remover download?"
                description={`As músicas de "${playlist?.name}" deixam de tocar sem conexão.\nElas continuam na biblioteca.`}
                action="Remover"
                onConfirm={() => playlist && setOffline(playlist.id, false)}
            />
            <ConfirmDeleteDialog
                open={kind === "deletePlaylist"}
                onOpenChange={setOpen}
                title="Apagar playlist?"
                description={`"${playlist?.name}" será apagada.\nAs músicas continuam na biblioteca.`}
                onConfirm={async () => {
                    if (!playlist || !(await deletePlaylist(playlist.id))) return
                    if (path === `/playlists/${playlist.id}`) navigate({ to: "/" })
                }}
            />
        </DialogsContext>
    )
}
