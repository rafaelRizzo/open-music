// Atalho: um botão que abre direto os destinos de playlist.
import { ListPlus } from "lucide-react"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { dropdownParts } from "./menu-parts"
import { PlaylistPickItems } from "./playlist-pick-items"
import type { AddToPlaylistButtonProps } from "./types"

export function AddToPlaylistButton({ tracks, className }: AddToPlaylistButtonProps) {
    return (
        <DropdownMenu>
            <Tip label="Adicionar à playlist">
                <DropdownMenuTrigger
                    render={
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Adicionar à playlist"
                            className={cn("data-popup-open:opacity-100", className)}
                        />
                    }
                >
                    <ListPlus />
                </DropdownMenuTrigger>
            </Tip>
            <DropdownMenuContent align="end" className="w-auto max-w-80 min-w-52">
                <PlaylistPickItems menu={dropdownParts} tracks={tracks} />
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
