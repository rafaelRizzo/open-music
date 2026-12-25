// Escolha de maiúsculas e minúsculas nos nomes das músicas.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { setTitleCase, titleCase, titleCases } from "@/lib/title-case"

export function TitleCasePicker() {
    const [selected, setSelected] = useState(titleCase)

    return (
        <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Nome das músicas</legend>
            {titleCases.map((c) => (
                <Button
                    key={c.value}
                    size="sm"
                    variant={c.value === selected ? "secondary" : "ghost"}
                    aria-pressed={c.value === selected}
                    onClick={() => {
                        setTitleCase(c.value)
                        setSelected(c.value)
                    }}
                >
                    {c.label}
                </Button>
            ))}
        </fieldset>
    )
}
