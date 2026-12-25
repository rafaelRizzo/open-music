// Input do app: sem autofill, correção ou sugestões do webview. Use este, não o de ui/.
import type { ComponentProps } from "react"
import { Input } from "@/components/ui/input"

export function TextInput(props: ComponentProps<typeof Input>) {
    return <Input autoComplete="off" spellCheck={false} {...props} />
}
