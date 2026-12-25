// Miniatura do próprio app com os tokens do tema: mesmas classes e peças da janela, reduzidas por zoom.
import { Disc3, Heart, Library, Minus, Pause, Settings, Shuffle, SkipBack, SkipForward, Square, X } from "lucide-react"
import type { CSSProperties } from "react"
import { Cover, Disc } from "@/components/shared/glyphs"
import { neutral, themeVars } from "@/lib/themes"
import { cn } from "@/lib/utils"
import type { ThemePreviewProps } from "./types"

const nav = [
    [Library, "Biblioteca"],
    [Heart, "Favoritas"],
    [Disc3, "Álbuns"],
] as const

export function ThemePreview({ theme, tracks }: ThemePreviewProps) {
    const plain = neutral.includes(theme.id)
    const style = { ...(plain ? {} : themeVars(theme)), fontFamily: theme.font }
    const [current] = tracks

    return (
        <svg viewBox="0 0 640 420" className="block w-full" aria-hidden="true">
            <foreignObject width="640" height="420">
                <div
                    inert
                    className={cn("bg-background text-foreground flex h-105 flex-col", plain && theme.mode)}
                    style={style as CSSProperties}
                >
                    <div className="relative flex h-9 shrink-0 items-center justify-center gap-2 text-xs font-semibold">
                        <Disc src={current.coverUrl} playing={false} className="size-5" /> {current.title}
                        <span className="text-muted-foreground absolute right-3 flex gap-6">
                            <Minus className="size-3.5" />
                            <Square className="size-3" />
                            <X className="size-3.5" />
                        </span>
                    </div>
                    <div className="flex min-h-0 flex-1 flex-col gap-(--gap,0.5rem) px-(--gap,0.5rem) pb-(--gap,0.5rem)">
                        <div className="flex min-h-0 flex-1 gap-(--gap,0.5rem)">
                            <div className="panel flex w-40 shrink-0 flex-col gap-0.5 p-2 text-xs">
                                {nav.map(([Icon, label], i) => (
                                    <span
                                        key={label}
                                        className={cn(
                                            "flex items-center gap-2 rounded-md px-2 py-1.5",
                                            !i && "bg-muted",
                                        )}
                                    >
                                        <Icon className="size-4" /> {label}
                                    </span>
                                ))}
                                <span className="text-muted-foreground mt-3 px-2">Playlists</span>
                                <span className="text-muted-foreground mt-auto flex items-center gap-2 px-2">
                                    <Settings className="size-4" /> Configurações
                                </span>
                            </div>
                            <div className="panel flex min-w-0 flex-1 flex-col gap-1 p-4">
                                <span className="border-input text-muted-foreground mb-3 rounded-md border px-3 py-1.5 text-xs">
                                    Cole um link do YouTube e aperte Enter
                                </span>
                                <div className="mb-2 flex items-center justify-between">
                                    <span className="text-2xl font-semibold tracking-tighter">Biblioteca</span>
                                    <span className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-xs">
                                        Tocar
                                    </span>
                                </div>
                                {tracks.map((t, i) => (
                                    <span
                                        key={t.id}
                                        className={cn("flex items-center gap-3 rounded-md px-2 py-1", !i && "bg-muted")}
                                    >
                                        <Cover src={t.coverUrl} className="size-9" />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm">{t.title}</span>
                                            <span className="text-muted-foreground block truncate text-xs">
                                                {t.artist}
                                            </span>
                                        </span>
                                    </span>
                                ))}
                            </div>
                        </div>
                        <div className="panel flex shrink-0 items-center gap-4 px-4 py-2">
                            <Disc src={current.coverUrl} playing={false} className="size-12" />
                            <div className="flex flex-1 flex-col items-center gap-2">
                                <div className="flex items-center gap-5">
                                    <Shuffle className="size-4" />
                                    <SkipBack className="size-4" />
                                    <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-full">
                                        <Pause className="size-4 fill-current" />
                                    </span>
                                    <SkipForward className="size-4" />
                                    <span className="text-xs">1x</span>
                                </div>
                                <span className="bg-muted h-1 w-4/5 overflow-hidden rounded-md">
                                    <span className="bg-primary block h-full w-1/3" />
                                </span>
                            </div>
                            <Heart className="size-4" />
                        </div>
                    </div>
                </div>
            </foreignObject>
        </svg>
    )
}
