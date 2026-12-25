// Formato e qualidade do áudio baixado.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { type AudioPrefs, audioPrefs, setAudioPrefs } from "@/lib/audio-prefs"
import type { DownloadOptionsProps } from "./types"

const formats = [
    {
        id: "m4a",
        name: "M4A",
        tag: "Padrão",
        text: "Original do YouTube, sem reconverter.\nToca em computador, celular e na maioria dos sons de carro novos.",
    },
    {
        id: "mp3",
        name: "MP3",
        tag: "Mais compatível",
        text: "Toca em praticamente qualquer aparelho, até som de carro antigo.\nReconverte, então demora mais.",
    },
] as const
const qualities = [
    ["320", "320 kbps"],
    ["192", "192 kbps"],
    ["128", "128 kbps"],
] as const
function Options<T extends string>({ label, options, value, onChange }: DownloadOptionsProps<T>) {
    return (
        <fieldset className="flex items-center gap-2">
            <legend className="sr-only">{label}</legend>
            <span className="text-muted-foreground w-20 text-xs">{label}</span>
            {options.map(([id, text]) => (
                <Button
                    key={id}
                    size="sm"
                    variant={id === value ? "secondary" : "ghost"}
                    aria-pressed={id === value}
                    onClick={() => onChange(id)}
                >
                    {text}
                </Button>
            ))}
        </fieldset>
    )
}

export function DownloadPicker() {
    const [prefs, setPrefs] = useState(audioPrefs)
    const change = (patch: Partial<AudioPrefs>) => {
        const next = { ...prefs, ...patch }
        setPrefs(next)
        setAudioPrefs(next)
    }

    return (
        <div className="space-y-2">
            <fieldset className="grid grid-cols-2 gap-2">
                <legend className="sr-only">Formato</legend>
                {formats.map((f) => (
                    <button
                        key={f.id}
                        type="button"
                        aria-pressed={prefs.format === f.id}
                        onClick={() => change({ format: f.id })}
                        className="hover:bg-muted/50 aria-pressed:border-primary aria-pressed:bg-muted flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors"
                    >
                        <span className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-base font-semibold">{f.name}</span>
                            {f.tag && <span className="rounded-full border px-2 py-0.5 text-[0.625rem]">{f.tag}</span>}
                        </span>
                        <span className="text-muted-foreground text-xs whitespace-pre-line">{f.text}</span>
                    </button>
                ))}
            </fieldset>
            {prefs.format === "mp3" && (
                <Options
                    label="Qualidade"
                    options={qualities}
                    value={prefs.quality}
                    onChange={(quality) => change({ quality })}
                />
            )}
        </div>
    )
}
