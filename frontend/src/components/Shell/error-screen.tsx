// Falha inesperada na tela: explica, deixa recarregar e mantém os botões da janela.
import type { ErrorComponentProps } from "@tanstack/react-router"
import { RotateCw } from "lucide-react"
import { EmptyRecord } from "@/components/shared/glyphs"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { errorMessage } from "@/lib/format"
// sem o player: o erro pode ter vindo dele
import { drag, useMaximised, WindowControls } from "./window-controls"

export function ErrorScreen({ error }: ErrorComponentProps) {
    const maximised = useMaximised()

    return (
        <div className="flex h-screen flex-col">
            <header style={drag} className="flex h-9 shrink-0 justify-end">
                <WindowControls maximised={maximised} />
            </header>
            <main className="panel m-2 mt-0 flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6">
                {/* o EmptyRecord cresce; a caixa o mantém junto do botão */}
                <div className="flex flex-col">
                    <EmptyRecord
                        title="Algo deu errado"
                        hint={"Sua biblioteca está salva.\nRecarregue para continuar."}
                    />
                </div>
                <Button onClick={() => window.location.reload()}>
                    <RotateCw data-icon="inline-start" /> Recarregar
                </Button>
                <details className="text-muted-foreground w-full max-w-md text-xs">
                    <summary className="cursor-pointer text-center">Detalhes do erro</summary>
                    <ScrollArea className="bg-muted mt-2 rounded-md [&_[data-slot=scroll-area-viewport]]:max-h-32">
                        <pre className="p-3 whitespace-pre-wrap select-text">{errorMessage(error)}</pre>
                    </ScrollArea>
                </details>
            </main>
        </div>
    )
}
