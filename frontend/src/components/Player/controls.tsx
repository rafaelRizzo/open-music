// Controles de reprodução, usados pela barra do player e pela tela da música.
import { Heart, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from "lucide-react"
import { motion } from "motion/react"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLibrary } from "@/hooks/library/use-library"
import { speeds, usePlayer } from "@/hooks/player/use-player"
import { cn } from "@/lib/utils"

const repeatLabels = { off: "Repetir", all: "Repetindo a lista", one: "Repetindo esta música" }

export function ShuffleButton() {
    const player = usePlayer()

    return (
        <Tip label={player.shuffled ? "Desligar aleatório" : "Aleatório"}>
            <Button
                variant={player.shuffled ? "secondary" : "ghost"}
                size="icon"
                aria-label="Aleatório"
                aria-pressed={player.shuffled}
                onClick={player.toggleShuffle}
            >
                <Shuffle />
            </Button>
        </Tip>
    )
}

export function RepeatButton() {
    const player = usePlayer()

    return (
        <Tip label={repeatLabels[player.repeat]}>
            <Button
                variant={player.repeat === "off" ? "ghost" : "secondary"}
                size="icon"
                aria-label={repeatLabels[player.repeat]}
                aria-pressed={player.repeat !== "off"}
                onClick={player.cycleRepeat}
            >
                {player.repeat === "one" ? <Repeat1 /> : <Repeat />}
            </Button>
        </Tip>
    )
}

// anterior, tocar e próxima
export function TransportButtons() {
    const player = usePlayer()
    const { current } = player

    return (
        <>
            <Tip label="Anterior">
                <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label="Anterior"
                    disabled={!current}
                    onClick={player.previous}
                >
                    <SkipBack />
                </Button>
            </Tip>
            <motion.div whileTap={{ scale: 0.9 }}>
                <Tip label={player.playing ? "Pausar (espaço)" : "Tocar (espaço)"}>
                    <Button
                        size="icon-lg"
                        className="size-9 rounded-full"
                        aria-label={player.playing ? "Pausar" : "Tocar"}
                        onClick={player.toggle}
                    >
                        {player.playing ? <Pause className="fill-current" /> : <Play className="fill-current" />}
                    </Button>
                </Tip>
            </motion.div>
            <Tip label="Próxima">
                <Button variant="ghost" size="icon-lg" aria-label="Próxima" disabled={!current} onClick={player.next}>
                    <SkipForward />
                </Button>
            </Tip>
        </>
    )
}

export function PlaybackControls() {
    return (
        <div className="flex items-center gap-2">
            <ShuffleButton />
            <TransportButtons />
            <RepeatButton />
        </div>
    )
}

export function SpeedMenu() {
    const player = usePlayer()

    return (
        <DropdownMenu>
            <Tip label="Velocidade">
                <DropdownMenuTrigger
                    render={<Button variant="ghost" className="w-11 tabular-nums" aria-label="Velocidade" />}
                >
                    {player.speed}x
                </DropdownMenuTrigger>
            </Tip>
            <DropdownMenuContent side="top" className="w-24">
                <DropdownMenuRadioGroup value={player.speed} onValueChange={player.changeSpeed}>
                    {speeds.map((s) => (
                        <DropdownMenuRadioItem key={s} value={s} closeOnClick>
                            {s}x
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export function FavoriteButton() {
    const { current } = usePlayer()
    const { toggleFavorite } = useLibrary()

    return (
        current && (
            <Tip label={current.favorite ? "Desfavoritar" : "Favoritar"}>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={current.favorite ? "Desfavoritar" : "Favoritar"}
                    aria-pressed={current.favorite}
                    onClick={() => toggleFavorite(current.id)}
                >
                    <Heart className={cn(current.favorite && "fill-current")} />
                </Button>
            </Tip>
        )
    )
}
