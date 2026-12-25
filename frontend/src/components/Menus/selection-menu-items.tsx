// Menu de várias faixas marcadas.
import { Heart, ListMinus, ListPlus, Trash2 } from "lucide-react"
import { useBulkActions } from "@/hooks/library/use-bulk-actions"
import { PlaylistPickItems } from "./playlist-pick-items"
import type { SelectionMenuItemsProps } from "./types"

export function SelectionMenuItems({ menu, tracks, playlist }: SelectionMenuItemsProps) {
    const actions = useBulkActions(tracks, playlist)
    const { Item, Separator, Sub, SubTrigger, SubContent } = menu

    return (
        <>
            <Item onClick={actions.favorite}>
                <Heart /> {actions.allFavorite ? "Desfavoritar" : "Favoritar"} {tracks.length} músicas
            </Item>
            <Sub>
                <SubTrigger>
                    <ListPlus /> Adicionar à playlist
                </SubTrigger>
                <SubContent>
                    <PlaylistPickItems menu={menu} tracks={tracks} />
                </SubContent>
            </Sub>
            {playlist && (
                <Item onClick={actions.remove}>
                    <ListMinus /> Remover da playlist
                </Item>
            )}
            <Separator />
            <Item variant="destructive" onClick={actions.destroy}>
                <Trash2 /> Apagar {tracks.length} músicas
            </Item>
        </>
    )
}
