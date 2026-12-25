import type { ComponentType, ReactNode } from "react"
import { Spinner } from "@/components/shared/glyphs"
import { Button } from "@/components/ui/button"
import { useUpdate } from "@/hooks/update/use-update"

type Props = { Section: ComponentType<{ title: string; hint: string; children: ReactNode }> }

export function UpdateSection({ Section }: Props) {
    const { status, checking, installing, check, apply } = useUpdate()

    return (
        <Section
            title="Atualização"
            hint={"Ao atualizar, o app fecha e abre de novo.\nSem instalador, o botão abre a página da versão."}
        >
            <div className="flex items-center justify-between gap-4 text-xs">
                <span>Versão atual: {status?.current ?? "-"}</span>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={checking || installing} onClick={check}>
                        {checking && <Spinner />}
                        Procurar atualização
                    </Button>
                    {status?.available && (
                        <Button size="sm" disabled={installing} onClick={apply}>
                            {installing && <Spinner />}
                            Atualizar para {status.latest}
                        </Button>
                    )}
                </div>
            </div>
        </Section>
    )
}
