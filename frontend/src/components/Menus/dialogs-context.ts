// Pedidos de diálogo feitos por qualquer menu.
import { createContext, use } from "react"
import type { Playlist, Track } from "@/hooks/library/use-library"

export type DialogRequest =
    | { kind: "editTrack"; track: Track }
    | { kind: "deleteTracks"; tracks: Track[] }
    | { kind: "newPlaylist"; tracks?: Track[] }
    | { kind: "renamePlaylist" | "deletePlaylist" | "removeDownload"; playlist: Playlist }

export const DialogsContext = createContext<((request: DialogRequest) => void) | null>(null)

export function useDialogs() {
    const open = use(DialogsContext)
    if (!open) throw new Error("useDialogs fora do DialogsProvider")
    return open
}
