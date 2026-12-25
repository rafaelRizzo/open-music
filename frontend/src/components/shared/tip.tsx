// Dica ao passar o mouse (ou focar) num botão que só tem ícone.
import type { ReactElement } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

type Props = { label: string; children: ReactElement; side?: "top" | "right" }

export function Tip({ label, children, side }: Props) {
    return (
        <Tooltip>
            <TooltipTrigger render={children} />
            <TooltipContent side={side}>{label}</TooltipContent>
        </Tooltip>
    )
}
