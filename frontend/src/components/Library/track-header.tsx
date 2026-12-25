// Nomes das colunas, clicáveis para ordenar; as larguras espelham as de TrackRow.
import { ArrowDown, ArrowUp, Clock } from "lucide-react"
import type { ReactNode } from "react"
import type { SortKey } from "@/lib/sort"
import { cn } from "@/lib/utils"
import type { TrackHeaderProps } from "./types"

const buttonClass = "hover:text-foreground focus-visible:ring-ring rounded-sm outline-none focus-visible:ring-2"

export function TrackHeader({ sort, onSort, onClear }: TrackHeaderProps) {
    const column = (key: SortKey, label: string, className: string, content: ReactNode = label) => {
        const Arrow = sort?.desc ? ArrowDown : ArrowUp
        const active = sort?.key === key
        return (
            <button
                type="button"
                onClick={() => onSort(key)}
                aria-label={`Ordenar por ${label}${active ? (sort.desc ? ", decrescente" : ", crescente") : ""}`}
                className={cn(buttonClass, "items-center gap-1", active && "text-foreground", className)}
            >
                {content}
                {active && <Arrow className="size-3" />}
            </button>
        )
    }

    return (
        <li
            data-header
            className="bg-card text-muted-foreground sticky top-0 z-10 flex items-center gap-3 border-b px-3 py-1.5 text-xs"
        >
            <button
                type="button"
                onClick={onClear}
                aria-label="Ordem original"
                className={cn(buttonClass, "mr-2 w-6 text-right")}
            >
                #
            </button>
            <span className="min-w-0 flex-[4]">{column("title", "Título", "flex")}</span>
            {column("album", "Álbum", "@3xl:flex hidden min-w-0 flex-[2]")}
            {column("addedAt", "Adicionada em", "@xl:flex hidden w-32 @3xl:w-auto @3xl:flex-[2]")}
            <span className="w-3.5" />
            {/* atalho de playlist e coração */}
            <span className="w-6" />
            <span className="w-6" />
            {column("duration", "Duração", "flex w-14 justify-end", <Clock className="size-3.5" />)}
            <span className="w-6" />
        </li>
    )
}
