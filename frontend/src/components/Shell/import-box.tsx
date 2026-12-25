// Campo de importação: Enter coloca o link na fila.

import { Download } from "lucide-react"
import { AnimatePresence } from "motion/react"
import { useState } from "react"
import { toast } from "sonner"
import { TextInput } from "@/components/shared/form/text-input"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useImport } from "@/hooks/library/use-import"
import { listKind, splitLinks } from "@/lib/links"
import { ImportCard } from "./import-card"
import { ListChoiceDialog } from "./list-choice-dialog"

export function ImportBox() {
    const { items, current, progress, speed, cancelling, tracks, enqueue, remove, retry, cancel } = useImport()
    const [link, setLink] = useState("")
    // links esperando a escolha; guardados ao fechar para o diálogo não mudar na animação
    const [pending, setPending] = useState<string[]>([])
    const [asking, setAsking] = useState(false)

    const submit = (wholeList: boolean, links: string[]) => {
        enqueue(links, wholeList)
        setLink("")
    }

    return (
        <div className="border-b px-6 py-3">
            <form
                className="flex gap-2"
                onSubmit={(e) => {
                    e.preventDefault()
                    const links = splitLinks(link)
                    if (!links.length) toast.error("Cole um link http(s) válido")
                    else if (links.some(listKind)) {
                        setPending(links)
                        setAsking(true)
                    } else submit(false, links)
                }}
            >
                <TextInput
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="Cole um link do YouTube e aperte Enter"
                    aria-label="Link para importar"
                />
                <Button type="submit" variant="secondary" disabled={!link.trim()}>
                    <Download data-icon="inline-start" /> Importar
                </Button>
            </form>
            <ListChoiceDialog
                open={asking}
                onOpenChange={setAsking}
                mix={pending.some((l) => listKind(l) === "mix")}
                onChoose={(wholeList) => {
                    setAsking(false)
                    submit(wholeList, pending)
                }}
            />
            <ScrollArea className="[&_[data-slot=scroll-area-viewport]]:max-h-64">
                <ul aria-label="Fila de importação" aria-live="polite">
                    <AnimatePresence initial={false}>
                        {items.map((item) => {
                            const running = item.id === current
                            return (
                                <ImportCard
                                    key={item.id}
                                    item={item}
                                    running={running}
                                    cancelling={running && cancelling}
                                    progress={running ? progress : null}
                                    speed={running ? speed : null}
                                    tracks={running ? tracks : []}
                                    onCancel={() => (running ? cancel() : remove(item.id))}
                                    onRetry={() => retry(item.id)}
                                />
                            )
                        })}
                    </AnimatePresence>
                </ul>
            </ScrollArea>
        </div>
    )
}
