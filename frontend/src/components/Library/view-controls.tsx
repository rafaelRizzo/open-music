// Alterna tabela e grade; na grade, sem cabeçalho de colunas, a ordem vem num menu.
import { ArrowDown, ArrowUp, ArrowUpDown, LayoutGrid, List } from "lucide-react"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { SortKey } from "@/lib/sort"
import type { ViewControlsProps } from "./types"

const views = [
    ["table", "Tabela", List],
    ["grid", "Lado a lado", LayoutGrid],
] as const

const sorts: [SortKey, string][] = [
    ["title", "Título"],
    ["album", "Álbum"],
    ["addedAt", "Adicionada"],
    ["duration", "Duração"],
]

export function ViewControls({ view, onView, sort, onSort, onClear }: ViewControlsProps) {
    const Arrow = sort?.desc ? ArrowDown : ArrowUp

    return (
        <>
            {view === "grid" && (
                <DropdownMenu>
                    <Tip label="Ordenar">
                        <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label="Ordenar" />}>
                            <ArrowUpDown />
                        </DropdownMenuTrigger>
                    </Tip>
                    <DropdownMenuContent align="end" className="w-auto min-w-52">
                        <DropdownMenuItem onClick={onClear}>Ordem original</DropdownMenuItem>
                        {sorts.map(([key, label]) => (
                            <DropdownMenuItem key={key} onClick={() => onSort(key)}>
                                {label}
                                {sort?.key === key && <Arrow className="ml-auto" />}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
            <fieldset className="flex gap-0.5">
                <legend className="sr-only">Modo de exibição</legend>
                {views.map(([id, label, Icon]) => (
                    <Tip key={id} label={label}>
                        <Button
                            variant={view === id ? "secondary" : "ghost"}
                            size="icon"
                            aria-label={label}
                            aria-pressed={view === id}
                            onClick={() => onView(id)}
                        >
                            <Icon />
                        </Button>
                    </Tip>
                ))}
            </fieldset>
        </>
    )
}
