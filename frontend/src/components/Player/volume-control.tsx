// Volume escondido atrás do ícone de som: clicar abre o controle com o botão de silenciar.
import { Volume2, VolumeX } from "lucide-react"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { Slider } from "@/components/ui/slider"
import { usePlayer } from "@/hooks/player/use-player"

export function VolumeControl() {
    const { volume, changeVolume } = usePlayer()
    const Icon = volume ? Volume2 : VolumeX

    return (
        <Popover>
            <Tip label="Volume">
                <PopoverTrigger render={<Button variant="ghost" size="icon" aria-label="Volume" />}>
                    <Icon />
                </PopoverTrigger>
            </Tip>
            <PopoverContent side="top" className="w-auto items-center gap-2 p-2">
                <PopoverTitle className="sr-only">Volume</PopoverTitle>
                <PopoverDescription className="sr-only">Ajuste o volume da música</PopoverDescription>
                <Slider
                    orientation="vertical"
                    aria-label="Nível do volume"
                    value={[volume * 100]}
                    onValueChange={(v) => changeVolume((typeof v === "number" ? v : v[0]) / 100)}
                />
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={volume ? "Silenciar" : "Ativar som"}
                    onClick={() => changeVolume(volume ? 0 : 1)}
                >
                    <Icon />
                </Button>
            </PopoverContent>
        </Popover>
    )
}
