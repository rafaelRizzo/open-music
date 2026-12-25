// Temas agrupados, cada um com a miniatura do app.
import { useLibrary } from "@/hooks/library/use-library"
import { type Theme, themes } from "@/lib/themes"
import { cn } from "@/lib/utils"
import { ThemePreview } from "./theme-preview"
import type { ThemePickerProps } from "./types"

const groups: Theme["group"][] = ["Escuros", "Claros", "Outro formato"]

// biblioteca vazia: a miniatura ainda precisa de faixas
const samples = ["Primeira música", "Outra música", "Mais uma", "A última"].map((title, i) => ({
    id: `sample-${i}`,
    title,
    artist: "Artista",
    coverUrl: undefined,
}))

export function ThemePicker({ selected, onSelect }: ThemePickerProps) {
    const { tracks } = useLibrary()
    const shown = tracks.length ? tracks.slice(0, 4) : samples

    return groups.map((group) => (
        <fieldset key={group} className="@container">
            <legend className="text-muted-foreground mb-1.5 text-xs">{group}</legend>
            <div className="grid grid-cols-2 gap-2 @2xl:grid-cols-3 @4xl:grid-cols-4 @6xl:grid-cols-6">
                {themes
                    .filter((t) => t.group === group)
                    .map((t) => (
                        <div
                            key={t.id}
                            className={cn(
                                "hover:border-ring has-focus-visible:ring-ring relative overflow-hidden rounded-md border has-focus-visible:ring-2",
                                selected === t.id && "border-primary ring-primary ring-1",
                            )}
                        >
                            <ThemePreview theme={t} tracks={shown} />
                            <p className="border-t px-2 py-1.5 text-xs font-medium">{t.name}</p>
                            <button
                                type="button"
                                aria-label={t.name}
                                aria-pressed={selected === t.id}
                                onClick={() => onSelect(t.id)}
                                className="absolute inset-0 outline-none"
                            />
                        </div>
                    ))}
            </div>
        </fieldset>
    ))
}
