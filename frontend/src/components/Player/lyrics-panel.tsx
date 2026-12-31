// Painel de letra (LRCLIB): capa ao fundo, linha atual em destaque e clique para pular.
import { useQuery } from "@tanstack/react-query"
import { Lyrics } from "@wails/go/app/App"
import { Minus, Plus } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Cover, EmptyRecord, Spinner } from "@/components/shared/glyphs"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { useLyricsOffset } from "@/hooks/player/use-lyrics-offset"
import { currentTime, useActiveLine, usePlayer } from "@/hooks/player/use-player"
import { errorMessage } from "@/lib/format"
import { estimateLines, type LyricLine, parseLrc } from "@/lib/lrc"
import { cn } from "@/lib/utils"

const fade = "[mask-image:linear-gradient(transparent,black_18%,black_82%,transparent)]"
const scroller = "no-scrollbar min-h-0 flex-1 overflow-y-auto px-6"

// quanto mais longe da linha atual, mais apagada
const opacities = [1, 0.5, 0.32, 0.2]

type SyncedProps = { lines: LyricLine[]; trackId: string; large?: boolean; estimated: boolean }

function SyncedLyrics({ lines, trackId, large, estimated }: SyncedProps) {
    const { seek } = usePlayer()
    // quem rolou à mão está lendo: a letra espera antes de voltar à linha atual
    const scrolledAt = useRef(0)
    // positivo adianta a letra: covers e clipes cantam em outro tempo que o original
    const [offset, setOffset] = useLyricsOffset(trackId)
    const [marking, setMarking] = useState(false)
    const active = useActiveLine(lines, offset)
    const boxRef = useRef<HTMLDivElement>(null)

    // rola só a caixa da letra: scrollIntoView moveria também os painéis em volta
    // biome-ignore lint/correctness/useExhaustiveDependencies: o ajuste recentraliza mesmo sem mudar de linha
    useEffect(() => {
        const box = boxRef.current
        // o motion não reaplica um ref que muda de elemento: a linha atual vem do DOM
        const line = box?.querySelector<HTMLElement>("[aria-current]")
        if (!box || !line || active < 0 || Date.now() - scrolledAt.current < 4000) return
        const offset = line.getBoundingClientRect().top - box.getBoundingClientRect().top
        const top = box.scrollTop + offset - (box.clientHeight - line.offsetHeight) / 2
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        box.scrollTo({ top, behavior: smooth ? "smooth" : "auto" })
    }, [active, offset])

    return (
        <div className="group/lyrics relative flex min-h-0 flex-1 flex-col">
            {estimated && (
                <p className="text-muted-foreground px-6 text-center text-[0.625rem]">
                    Tempo aproximado: essa letra não tem marcação.
                </p>
            )}
            {/* biome-ignore lint/a11y/noStaticElementInteractions: só observa a rolagem; quem age são os botões das linhas */}
            {/* biome-ignore lint/a11y/useKeyWithClickEvents: Enter num botão da linha também dispara este clique */}
            <div
                ref={boxRef}
                onWheel={() => (scrolledAt.current = Date.now())}
                // clicar numa linha é querer acompanhar de novo
                onClick={() => (scrolledAt.current = 0)}
                className={cn(
                    scroller,
                    fade,
                    "[container-type:size]",
                    large ? "text-center" : "max-[1099px]:text-center",
                )}
            >
                <ol className="space-y-4 py-[40cqh]">
                    {lines.map((line, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: a lista é fixa e linhas se repetem
                        <li key={i}>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!marking) return seek(Math.max(0, line.time - offset))
                                    setOffset(line.time - currentTime())
                                    setMarking(false)
                                }}
                                aria-current={i === active ? "true" : undefined}
                                style={{
                                    opacity: active < 0 ? 0.5 : opacities[Math.min(Math.abs(i - active), 3)],
                                    scale: i === active ? 1 : 0.9,
                                }}
                                className={cn(
                                    "leading-snug font-bold tracking-tight text-balance transition-[opacity,scale] duration-300 outline-none hover:opacity-100! focus-visible:underline motion-reduce:transition-none",
                                    large
                                        ? "text-[clamp(1.125rem,2.2vw,1.875rem)]"
                                        : "origin-left text-left text-xl max-[1099px]:origin-center max-[1099px]:text-center",
                                )}
                            >
                                {line.text || "♪"}
                            </button>
                        </li>
                    ))}
                </ol>
            </div>
            {/* os ajustes só aparecem com o mouse na letra, pelo teclado ou enquanto se marca a linha */}
            <footer
                className={cn(
                    "flex items-center justify-between gap-2 px-4 py-3 opacity-0 transition-opacity group-hover/lyrics:opacity-100 group-has-[:focus-visible]/lyrics:opacity-100 max-[1099px]:justify-center max-[1099px]:gap-6",
                    // na tela grande flutua sobre a letra, para não roubar altura
                    large &&
                        "bg-popover absolute bottom-2 left-1/2 w-max -translate-x-1/2 gap-6 rounded-full border py-1",
                    marking && "opacity-100",
                )}
            >
                <Button variant={marking ? "secondary" : "ghost"} size="sm" onClick={() => setMarking((m) => !m)}>
                    {marking ? "Clique na linha cantada agora" : "Sincronizar"}
                </Button>
                <div className="flex items-center gap-1 text-xs tabular-nums">
                    <Tip label="Atrasar a letra 0,5 s">
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Atrasar a letra"
                            onClick={() => setOffset(offset - 0.5)}
                        >
                            <Minus />
                        </Button>
                    </Tip>
                    <button type="button" title="Zerar ajuste" className="w-12" onClick={() => setOffset(0)}>
                        {offset > 0 && "+"}
                        {offset.toFixed(1)}s
                    </button>
                    <Tip label="Adiantar a letra 0,5 s">
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Adiantar a letra"
                            onClick={() => setOffset(offset + 0.5)}
                        >
                            <Plus />
                        </Button>
                    </Tip>
                </div>
            </footer>
        </div>
    )
}

// a capa desfocada ao fundo, do painel e da tela cheia
export function LyricsBackdrop({ id, src }: { id: string; src: string }) {
    return (
        <>
            <motion.img
                key={id}
                src={src}
                alt=""
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.22 }}
                transition={{ duration: 0.8 }}
                className="absolute inset-0 -z-10 size-full scale-150 object-cover blur-3xl saturate-150 [:root[data-theme=oled]_&]:hidden"
            />
            <div
                className="grain pointer-events-none absolute inset-0 -z-10 [:root[data-theme=oled]_&]:hidden"
                aria-hidden="true"
            />
        </>
    )
}

// a mesma consulta serve à letra e à tela grande, que se ajusta quando não há letra
export function useLyrics() {
    const { current } = usePlayer()
    const { data, isFetching, error } = useQuery({
        // dados editados mudam a busca
        queryKey: ["lyrics", current?.id, current?.title, current?.artist, current?.album],
        queryFn: () => Lyrics(current?.id ?? ""),
        enabled: !!current,
        staleTime: Number.POSITIVE_INFINITY,
    })
    // sem marcação de tempo, estima: a letra anda igual, e o ajuste continua valendo
    const { lines, estimated } = useMemo(() => {
        const synced = parseLrc(data?.syncedLyrics ?? "")
        if (synced.length) return { lines: synced, estimated: false }
        return { lines: estimateLines(data?.plainLyrics ?? "", current?.duration ?? 0), estimated: true }
    }, [data, current?.duration])

    return { current, isFetching, error, lines, estimated }
}

export function LyricsBody({ large }: { large?: boolean }) {
    const { current, isFetching, error, lines, estimated } = useLyrics()

    if (isFetching) return <Spinner className="m-auto" />
    if (error) return <EmptyRecord title="Não deu para buscar a letra" hint={errorMessage(error)} />
    if (lines.length)
        return (
            <SyncedLyrics
                key={current?.id}
                trackId={current?.id ?? ""}
                lines={lines}
                large={large}
                estimated={estimated}
            />
        )
    return (
        <EmptyRecord
            title={current ? "Letra não encontrada" : "Nada tocando"}
            hint={current ? "Ajuste título e artista em Editar informações e tente de novo." : "Dê play numa música."}
        />
    )
}

export function LyricsPanel() {
    const { current } = usePlayer()

    return (
        <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            className="panel w-[360px] shrink-0 overflow-hidden max-[1099px]:w-auto max-[1099px]:flex-1"
        >
            <div className="relative isolate flex h-full w-full flex-col">
                {current?.coverUrl && <LyricsBackdrop id={current.id} src={current.coverUrl} />}
                {current && (
                    <header className="flex items-center gap-3 px-6 pt-5 pb-2 max-[1099px]:justify-center">
                        <Cover src={current.coverUrl} className="size-11" />
                        <div className="min-w-0">
                            <p data-title className="truncate text-sm font-semibold">
                                {current.title}
                            </p>
                            <p className="text-muted-foreground truncate text-xs">{current.artist}</p>
                        </div>
                    </header>
                )}
                <LyricsBody />
            </div>
        </motion.aside>
    )
}
