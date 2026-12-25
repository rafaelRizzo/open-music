import type { Theme } from "@/lib/themes"

export type ThemePickerProps = { selected: string; onSelect: (id: string) => void }

export type ThemePreviewProps = {
    theme: Theme
    tracks: { id: string; title: string; artist: string; coverUrl?: string }[]
}

export type DownloadOptionsProps<T extends string> = {
    label: string
    options: readonly (readonly [T, string])[]
    value: T
    onChange: (value: T) => void
}
