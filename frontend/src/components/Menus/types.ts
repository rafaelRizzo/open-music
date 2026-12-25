import type { ComponentType, ReactNode } from "react"
import type { Playlist, Track } from "@/hooks/library/use-library"

// o mesmo conteúdo serve ao menu de três pontos e ao de botão direito
export type MenuParts = {
    Item: ComponentType<{
        children: ReactNode
        onClick?: () => void
        disabled?: boolean
        variant?: "default" | "destructive"
    }>
    Separator: ComponentType
    Sub: ComponentType<{ children: ReactNode }>
    SubTrigger: ComponentType<{ children: ReactNode }>
    SubContent: ComponentType<{ children: ReactNode }>
}

export type TrackMenuItemsProps = { menu: MenuParts; track: Track; playlist?: Playlist }

export type PlaylistMenuItemsProps = { menu: MenuParts; playlist: Playlist }

export type PlaylistPickItemsProps = { menu: MenuParts; tracks: Track[] }

export type SelectionMenuItemsProps = { menu: MenuParts; tracks: Track[]; playlist?: Playlist }

export type AddToPlaylistButtonProps = { tracks: Track[]; className?: string }
