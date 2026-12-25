// Um link da importação: capa, nome, etapa e barra de andamento.
import { ArrowDown, ArrowUp, Check, Music, RotateCw, TriangleAlert, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { Spinner } from "@/components/shared/glyphs"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { formatSpeed } from "@/lib/format"
import { thumbnail } from "@/lib/links"
import { cn } from "@/lib/utils"
import type { ImportCardProps } from "./types"

const stages: Record<string, string> = {
    prepare: "Preparando",
    fetch: "Preparando",
    download: "Baixando",
    convert: "Convertendo",
    upload: "Salvando",
    done: "Pronta",
    failed: "Falhou",
}
// caminho de uma música sozinha; o índice diz quantos trechos já passaram
const steps = ["prepare", "download", "convert", "upload"]

function Bar({ value, className }: { value: number; className?: string }) {
    return (
        <span className={cn("bg-foreground/10 block h-1 overflow-hidden rounded-full", className)}>
            <span
                className="bg-foreground block h-full origin-left rounded-full transition-transform duration-300 motion-reduce:transition-none"
                style={{ transform: `scaleX(${value})` }}
            />
        </span>
    )
}

function Pop({ className }: { className: string }) {
    return (
        <motion.span
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className={cn("text-foreground grid place-items-center", className)}
        >
            <Check className="size-4" strokeWidth={3} />
        </motion.span>
    )
}

export function ImportCard({ item, running, cancelling, progress, speed, tracks, onCancel, onRetry }: ImportCardProps) {
    const image = thumbnail(item.link)
    const [broken, setBroken] = useState(false)
    const batch = running && progress?.stage === "batch"
    const stage = progress?.stage ?? "prepare"
    const percent = Math.round(progress?.percent ?? 0)
    const title =
        running && !batch && tracks[0]?.title
            ? tracks[0].title
            : item.wholeList
              ? "Lista do YouTube"
              : "Música do YouTube"

    let status = "Na fila"
    if (item.done) status = "Pronta"
    else if (item.error) status = item.error
    else if (running && cancelling) status = "Cancelando..."
    else if (batch) status = `${progress.item} de ${progress.total} prontas`
    else if (running) status = stage === "download" ? `${stages[stage]} ${percent}%` : stages[stage]
    const busy = running && !item.error && !cancelling

    return (
        <motion.li
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
        >
            <div
                className={cn(
                    "mt-2 rounded-lg border p-2",
                    item.error ? "border-destructive/40 bg-destructive/10" : "bg-muted/40",
                )}
            >
                <div className="flex items-center gap-3">
                    <span className="bg-muted text-muted-foreground relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md">
                        {item.error ? (
                            <TriangleAlert className="text-destructive size-4" />
                        ) : (
                            <Music className="size-4" />
                        )}
                        {image && !broken && !item.error && (
                            <img
                                src={image}
                                alt=""
                                className="absolute inset-0 size-full object-cover"
                                onError={() => setBroken(true)}
                            />
                        )}
                        {item.done && <Pop className="bg-background/75 absolute inset-0" />}
                    </span>
                    <div className="min-w-0 flex-1" title={item.link}>
                        <p className="truncate text-xs font-medium">{title}</p>
                        <p
                            className={cn(
                                "flex items-center gap-1.5 text-xs tabular-nums",
                                item.error ? "text-destructive" : "text-muted-foreground",
                            )}
                        >
                            {busy && <Spinner className="size-3 shrink-0" />}
                            {/* a chave troca a cada número: o contador sobe a cada música pronta */}
                            <motion.span
                                key={batch ? progress.item : "status"}
                                initial={batch ? { y: 6, opacity: 0 } : false}
                                animate={{ y: 0, opacity: 1 }}
                                className="min-w-0"
                            >
                                {status}
                            </motion.span>
                        </p>
                    </div>
                    {busy && speed && (speed.down > 0 || speed.up > 0) && (
                        <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs tabular-nums">
                            {speed.down > 0 && (
                                <>
                                    <ArrowDown className="size-3" aria-label="Baixando do YouTube" />
                                    {formatSpeed(speed.down)}
                                </>
                            )}
                            {speed.up > 0 && (
                                <>
                                    <ArrowUp className="ml-2 size-3" aria-label="Enviando" />
                                    {formatSpeed(speed.up)}
                                </>
                            )}
                        </span>
                    )}
                    {item.error && !running && (
                        <Tip label="Tentar de novo">
                            <Button variant="ghost" size="icon-sm" aria-label="Tentar de novo" onClick={onRetry}>
                                <RotateCw />
                            </Button>
                        </Tip>
                    )}
                    {!item.done && (
                        <Tip label={running ? "Cancelar importação" : "Tirar da fila"}>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={running ? "Cancelar importação" : "Tirar da fila"}
                                disabled={running && cancelling}
                                onClick={onCancel}
                            >
                                <X />
                            </Button>
                        </Tip>
                    )}
                </div>

                {batch && <Bar className="mt-2" value={progress.total ? progress.item / progress.total : 0} />}
                {running && !batch && !item.error && (
                    // um trecho por etapa: dá para ver onde está e o que falta
                    <span className="mt-2 flex gap-1" aria-hidden="true">
                        {steps.map((step, i) => {
                            const at = Math.max(0, steps.indexOf(stage))
                            const value = i < at ? 1 : i > at ? 0 : step === "download" ? percent / 100 : 1
                            return (
                                <Bar
                                    key={step}
                                    value={value}
                                    className={cn(
                                        "flex-1",
                                        i === at && step !== "download" && "animate-pulse motion-reduce:animate-none",
                                    )}
                                />
                            )
                        })}
                    </span>
                )}

                {batch && tracks.length > 0 && (
                    <ul aria-label="Músicas em andamento" className="mt-2 border-t pt-1">
                        {/* entra de baixo, sai para o lado: dá para ver a próxima tomando o lugar */}
                        <AnimatePresence initial={false}>
                            {tracks.map((t) => (
                                <motion.li
                                    key={t.id}
                                    layout="position"
                                    initial={{ height: 0, opacity: 0, y: 10 }}
                                    animate={{ height: "auto", opacity: 1, y: 0 }}
                                    exit={{ height: 0, opacity: 0, x: 24 }}
                                    className="text-muted-foreground overflow-hidden text-xs"
                                >
                                    <div
                                        className={cn(
                                            "flex items-center gap-3 pt-1 transition-colors",
                                            t.stage === "done" && "text-foreground",
                                            t.stage === "failed" && "text-destructive",
                                        )}
                                    >
                                        <span data-title className="min-w-0 flex-1 truncate">
                                            {t.title}
                                        </span>
                                        <span className="shrink-0 tabular-nums">{stages[t.stage]}</span>
                                        <span className="flex w-20 shrink-0 justify-end">
                                            {t.stage === "done" ? (
                                                <Pop className="size-4" />
                                            ) : t.stage === "failed" ? (
                                                <TriangleAlert className="size-4" />
                                            ) : (
                                                <Bar
                                                    className={cn(
                                                        "w-full",
                                                        t.stage === "fetch" &&
                                                            "animate-pulse motion-reduce:animate-none",
                                                    )}
                                                    value={
                                                        t.stage === "download"
                                                            ? t.percent / 100
                                                            : t.stage === "fetch"
                                                              ? 0
                                                              : 1
                                                    }
                                                />
                                            )}
                                        </span>
                                    </div>
                                </motion.li>
                            ))}
                        </AnimatePresence>
                    </ul>
                )}
            </div>
        </motion.li>
    )
}
