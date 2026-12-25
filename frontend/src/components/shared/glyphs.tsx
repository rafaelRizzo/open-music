// Animações e selos: barras de carregando, disco vazio, equalizador da faixa tocando e capa.
import { motion } from "motion/react"
import { cn } from "@/lib/utils"

const forever = (duration: number) => ({ duration, repeat: Number.POSITIVE_INFINITY, ease: "linear" as const })

// CSS puro em transform: o compositor anima mesmo com a thread principal ocupada carregando
export function Spinner({ className }: { className?: string }) {
    return (
        <div role="status" aria-label="Carregando" className={cn("size-8", className)}>
            {/* gira a camada inteira: fica liso mesmo com a tela ocupada */}
            <svg
                viewBox="0 0 24 24"
                className="size-full animate-spin will-change-transform [animation-duration:0.8s] motion-reduce:animate-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                aria-hidden="true"
            >
                <circle cx="12" cy="12" r="9" opacity="0.2" />
                <path d="M12 3a9 9 0 0 1 9 9" />
            </svg>
        </div>
    )
}

export function Equalizer({ playing }: { playing: boolean }) {
    return (
        <svg viewBox="0 0 14 14" className="size-3.5" aria-hidden="true">
            {[0, 5, 10].map((x, i) => (
                <motion.rect
                    key={x}
                    x={x}
                    width="3"
                    height="14"
                    rx="1"
                    fill="currentColor"
                    style={{ originY: 1 }}
                    animate={{ scaleY: playing ? [0.3, 1, 0.5, 0.8, 0.3] : 0.25 }}
                    transition={playing ? { ...forever(0.8 + i * 0.17), ease: "easeInOut" } : { duration: 0.2 }}
                />
            ))}
        </svg>
    )
}

export function Cover({ src, className }: { src?: string; className?: string }) {
    return (
        <div className={cn("bg-muted aspect-square shrink-0 overflow-hidden rounded-md", className)}>
            {src ? (
                <img src={src} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
                <svg viewBox="0 0 48 48" className="text-muted-foreground/50 size-full" aria-hidden="true">
                    <circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" />
                    <circle cx="24" cy="24" r="4" fill="currentColor" />
                </svg>
            )}
        </div>
    )
}

// a capa vira o selo de um vinil que gira enquanto toca
export function Disc({ src, playing, className }: { src?: string; playing: boolean; className?: string }) {
    return (
        // a sombra e o reflexo ficam parados, como num disco de verdade: só o de dentro gira
        <div
            className={cn(
                "@container relative aspect-square shrink-0 rounded-full shadow-[0_2px_5px_rgb(0_0_0/0.3)]",
                className,
            )}
        >
            <div
                className="absolute inset-0 animate-[spin_6s_linear_infinite] rounded-full bg-neutral-900 [backface-visibility:hidden] motion-reduce:animate-none [[data-minimised]_&]:[animation-play-state:paused]!"
                // pausar mantém o ângulo: retomar continua de onde parou
                style={{ animationPlayState: playing ? "running" : "paused" }}
            >
                <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 text-neutral-700 @max-[2rem]:hidden"
                    aria-hidden="true"
                >
                    {[47, 42, 37].map((r) => (
                        <circle
                            key={r}
                            cx="50"
                            cy="50"
                            r={r}
                            fill="none"
                            stroke="currentColor"
                            vectorEffect="non-scaling-stroke"
                        />
                    ))}
                </svg>
                <Cover src={src} className="absolute inset-[22%] rounded-full" />
                <span className="bg-background absolute inset-[47%] rounded-full" />
            </div>
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_200deg,transparent_6%,rgb(255_255_255/0.16)_13%,transparent_22%,transparent_52%,rgb(255_255_255/0.1)_63%,transparent_74%)] [mask-image:radial-gradient(circle_closest-side,transparent_55%,black_58%)]"
            />
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_1px_1px_rgb(255_255_255/0.18),inset_0_-1px_3px_rgb(0_0_0/0.45),inset_0_0_0_1px_rgb(255_255_255/0.07)]"
            />
        </div>
    )
}

export function EmptyRecord({ title, hint }: { title: string; hint: string }) {
    const draw = { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1.1 } }
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
            <svg
                viewBox="0 0 120 100"
                className="text-muted-foreground w-32"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
            >
                <motion.circle cx="52" cy="50" r="40" {...draw} />
                <motion.circle cx="52" cy="50" r="28" opacity="0.4" {...draw} />
                <motion.circle cx="52" cy="50" r="10" {...draw} />
                <motion.path d="M108 12 v34 l-22 20" strokeWidth="2" strokeLinecap="round" {...draw} />
            </svg>
            <p className="text-sm font-medium">{title}</p>
            <p className="text-muted-foreground max-w-xs text-xs">{hint}</p>
        </div>
    )
}
