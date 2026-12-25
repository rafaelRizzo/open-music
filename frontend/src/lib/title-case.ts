// Como os nomes das músicas aparecem. Só muda a tela: o que está salvo fica como veio.
import { savePref } from "@/lib/prefs"

const storageKey = "title-case"

export const titleCases = [
    { value: "original", label: "Como veio" },
    { value: "upper", label: "MAIÚSCULAS" },
    { value: "lower", label: "minúsculas" },
] as const

export type TitleCase = (typeof titleCases)[number]["value"]

export const titleCase = () => titleCases.find((c) => c.value === localStorage.getItem(storageKey))?.value ?? "original"

// o CSS pega quem tem data-title (index.css)
export const initTitleCase = () => {
    document.documentElement.dataset.titles = titleCase()
}

export const setTitleCase = (value: TitleCase) => {
    savePref(storageKey, value)
    document.documentElement.dataset.titles = value
}
