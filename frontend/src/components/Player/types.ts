import type { Track } from "@/hooks/library/use-library"

export type QueueRowProps = { track: Track; onPlay: () => void; onRemove?: () => void }

// onStep: -1 sobe, 1 desce
export type UpcomingRowProps = QueueRowProps & { onStep: (by: number) => void }

export type PlayerBarProps = { panel: string; onTogglePanel: (name: string) => void; onExpand: () => void }

export type NowPlayingProps = { onClose: () => void }

export type OrbitProps = { duration: number }

export type QueueSheetProps = { open: boolean; onClose: () => void }
