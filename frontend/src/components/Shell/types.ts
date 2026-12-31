import type { ReactNode } from "react"
import type { ImportItem, ImportProgress, ImportSpeed, ImportTrack } from "@/hooks/library/use-import"

export type SidebarProps = { compact: boolean; onNavigate: () => void }

export type ListChoiceDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    mix: boolean
    onChoose: (wholeList: boolean) => void
}

export type ImportCardProps = {
    item: ImportItem
    running: boolean
    cancelling: boolean
    progress: ImportProgress | null
    speed: ImportSpeed | null
    tracks: ImportTrack[]
    onCancel: () => void
    onRetry: () => void
}

export type PlaylistDropProps = { id: string; children: ReactNode }
