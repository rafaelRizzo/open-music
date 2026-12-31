// Barra flutuante das faixas marcadas.
import { CheckCheck, Heart, ListMinus, Trash2, X } from "lucide-react"
import { motion } from "motion/react"
import { AddToPlaylistButton } from "@/components/Menus/add-to-playlist-button"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { useBulkActions } from "@/hooks/library/use-bulk-actions"
import { plural } from "@/lib/format"
import { isMac } from "@/lib/platform"
import { cn } from "@/lib/utils"
import type { SelectionBarProps } from "./types"

export function SelectionBar({ tracks, playlist, onSelectAll, onClear }: SelectionBarProps) {
    const actions = useBulkActions(tracks, playlist)
    const favorite = actions.allFavorite ? "Desfavoritar" : "Favoritar"

    return (
        <motion.div
            role="toolbar"
            aria-label="Músicas selecionadas"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="bg-popover absolute bottom-4 left-1/2 z-10 flex w-max -translate-x-1/2 items-center gap-1 rounded-lg border p-1 pl-3 shadow-lg"
        >
            <span className="mr-2 text-xs tabular-nums" aria-live="polite">
                {plural(tracks.length, "selecionada")}
            </span>
            <Tip label={`Selecionar todas (${isMac ? "⌘A" : "Ctrl+A"})`}>
                <Button variant="ghost" size="icon-sm" aria-label="Selecionar todas" onClick={onSelectAll}>
                    <CheckCheck />
                </Button>
            </Tip>
            <Tip label={favorite}>
                <Button variant="ghost" size="icon-sm" aria-label={favorite} onClick={actions.favorite}>
                    <Heart className={cn(actions.allFavorite && "fill-current")} />
                </Button>
            </Tip>
            <AddToPlaylistButton tracks={tracks} />
            {playlist && (
                <Tip label="Remover da playlist (Delete)">
                    <Button variant="ghost" size="icon-sm" aria-label="Remover da playlist" onClick={actions.remove}>
                        <ListMinus />
                    </Button>
                </Tip>
            )}
            <Tip label={playlist ? "Apagar da biblioteca (Shift+Delete)" : "Apagar (Delete)"}>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Apagar"
                    className="text-destructive"
                    onClick={actions.destroy}
                >
                    <Trash2 />
                </Button>
            </Tip>
            <Tip label="Limpar seleção (Esc)">
                <Button variant="ghost" size="icon-sm" aria-label="Limpar seleção" onClick={onClear}>
                    <X />
                </Button>
            </Tip>
        </motion.div>
    )
}
