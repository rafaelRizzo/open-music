// Link com mix ou playlist: baixar só a música ou a lista toda.
import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { ListChoiceDialogProps } from "./types"

export function ListChoiceDialog({ open, onOpenChange, mix, onChoose }: ListChoiceDialogProps) {
    // o diálogo focaria o X: assim o Enter já baixa só esta
    const first = useRef<HTMLButtonElement>(null)

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent initialFocus={first}>
                <DialogHeader>
                    <DialogTitle>{mix ? "Esse link é de um mix" : "Esse link é de uma playlist"}</DialogTitle>
                    <DialogDescription>
                        <span className="block">O que você quer baixar?</span>
                        {mix && <span className="block">O mix não tem fim, então vão só as 50 primeiras.</span>}
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-2">
                    <Button ref={first} onClick={() => onChoose(false)}>
                        Só esta música
                    </Button>
                    <Button variant="outline" onClick={() => onChoose(true)}>
                        {mix ? "50 músicas do mix" : "A playlist inteira"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
