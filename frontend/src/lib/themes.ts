// Temas: cada um é um punhado de cores (e, em alguns, forma). O resto dos tokens é derivado daqui.
export type Theme = {
    id: string
    name: string
    group: "Escuros" | "Claros" | "Outro formato"
    mode: "dark" | "light"
    // fundo, painel, texto, destaque
    colors: [string, string, string, string]
    radius?: string
    gap?: string
    border?: string
    borderColor?: string
    shadow?: string
    font?: string
}

const mono = "'Cascadia Mono', Consolas, monospace"
const serif = "Georgia, 'Times New Roman', serif"

const dark = (id: string, name: string, colors: Theme["colors"]): Theme => ({
    id,
    name,
    group: "Escuros",
    mode: "dark",
    colors,
})
const light = (id: string, name: string, colors: Theme["colors"]): Theme => ({
    ...dark(id, name, colors),
    group: "Claros",
    mode: "light",
})
const shaped = (theme: Theme, shape: Partial<Theme>): Theme => ({ ...theme, ...shape, group: "Outro formato" })

// "dark" e "light" são os neutros do index.css (classes .dark e .light): não geram CSS
export const neutral = ["dark", "light"]

// neutro primeiro, depois em ordem alfabética dentro de cada grupo
export const themes: Theme[] = [
    dark("dark", "Neutro escuro", ["#0a0a0a", "#171717", "#fafafa", "#e5e5e5"]),
    dark("blue-planet", "Blue Planet", ["#000e23", "#011a3a", "#f0f7ff", "#4cc2ff"]),
    dark("catppuccin", "Catppuccin Mocha", ["#11111b", "#1e1e2e", "#cdd6f4", "#cba6f7"]),
    dark("deep-space", "Deep Space", ["#09090b", "#18181b", "#f4f4f5", "#46c19a"]),
    dark("dracula", "Dracula", ["#21222c", "#282a36", "#f8f8f2", "#bd93f9"]),
    dark("everforest", "Everforest", ["#232a2e", "#2d353b", "#d3c6aa", "#a7c080"]),
    dark("gruvbox", "Gruvbox", ["#1d2021", "#282828", "#ebdbb2", "#fabd2f"]),
    dark("kanagawa", "Kanagawa", ["#16161d", "#1f1f28", "#dcd7ba", "#7e9cd8"]),
    dark("laserwave", "Laserwave", ["#27212e", "#322b3b", "#f8f4fc", "#eb64b9"]),
    dark("mars", "Mars", ["#140705", "#2a0f0a", "#fdeee9", "#ff7a45"]),
    dark("monokai", "Monokai", ["#1e1f1c", "#272822", "#f8f8f2", "#a6e22e"]),
    dark("moon", "Moon", ["#1f1f1c", "#313332", "#fafaf9", "#e7e5df"]),
    dark("nord", "Nord", ["#242933", "#2e3440", "#eceff4", "#88c0d0"]),
    // preto puro: no OLED o pixel apaga
    {
        ...dark("oled", "OLED", ["#000000", "#000000", "#f5f5f5", "#e5e5e5"]),
        borderColor: "#1f1f1f",
    },
    dark("one-dark", "One Dark", ["#21252b", "#282c34", "#dcdfe4", "#61afef"]),
    dark("purple", "Purple", ["#15141c", "#1f1d2b", "#f5f3ff", "#a78bfa"]),
    dark("rose-pine", "Rosé Pine", ["#191724", "#26233a", "#e0def4", "#ebbcba"]),
    dark("tokyo-night", "Tokyo Night", ["#16161e", "#1a1b26", "#c0caf5", "#7aa2f7"]),

    light("light", "Neutro claro", ["#f0f0f0", "#ffffff", "#0a0a0a", "#171717"]),
    light("catppuccin-latte", "Catppuccin Latte", ["#e6e9ef", "#eff1f5", "#4c4f69", "#8839ef"]),
    light("gruvbox-light", "Gruvbox Claro", ["#ebdbb2", "#fbf1c7", "#3c3836", "#af3a03"]),
    light("nord-light", "Nord Claro", ["#e5e9f0", "#f4f6f9", "#2e3440", "#5e81ac"]),
    light("rose-pine-dawn", "Rosé Pine Dawn", ["#f2e9e1", "#fffaf3", "#575279", "#907aa9"]),
    light("solarized", "Solarized", ["#eee8d5", "#fdf6e3", "#073642", "#1f6f9f"]),

    shaped(dark("bubble", "Bolha", ["#14101f", "#211a33", "#f4efff", "#ff8fab"]), {
        radius: "1.25rem",
        gap: "0.875rem",
    }),
    shaped(dark("brutalist", "Brutalista", ["#000000", "#000000", "#ffffff", "#ffe500"]), {
        radius: "0px",
        border: "2px",
        borderColor: "#ffffff",
    }),
    shaped(dark("flat", "Colado", ["#101012", "#151518", "#ededf0", "#e5e5e5"]), { radius: "0px", gap: "0px" }),
    shaped(light("paper", "Papel", ["#e9e1d1", "#f8f3e8", "#2b2620", "#8c3b2a"]), {
        radius: "0.125rem",
        font: serif,
        shadow: "0 1px 6px rgb(0 0 0 / 0.12)",
    }),
    shaped(dark("square", "Reto", ["#0a0a0a", "#171717", "#fafafa", "#e5e5e5"]), { radius: "0px" }),
    shaped(dark("terminal", "Terminal", ["#000000", "#050a05", "#b8ffb8", "#33ff66"]), {
        radius: "0px",
        gap: "0.25rem",
        font: mono,
        borderColor: "#1d5c2e",
    }),
]

export const themeMode = (id: string): "light" | "dark" => themes.find((t) => t.id === id)?.mode ?? "dark"

export const themeVars = ({ id, colors: [bg, card, fg, primary], ...shape }: Theme) => {
    const soft = `color-mix(in oklab, ${fg} 10%, ${card})`
    const line = shape.borderColor ?? `color-mix(in oklab, ${fg} 14%, ${card})`
    const dim = `color-mix(in oklab, ${fg} 68%, ${bg})`
    const tokens: Record<string, string | undefined> = {
        background: bg,
        card,
        popover: card,
        foreground: fg,
        "card-foreground": fg,
        "popover-foreground": fg,
        "secondary-foreground": fg,
        "accent-foreground": fg,
        secondary: soft,
        muted: soft,
        accent: soft,
        "muted-foreground": dim,
        primary,
        "primary-foreground": themeMode(id) === "dark" ? bg : card,
        border: line,
        input: line,
        ring: dim,
        radius: shape.radius,
        gap: shape.gap,
        "panel-border": shape.border,
        "panel-shadow": shape.shadow,
    }
    return Object.fromEntries(Object.entries(tokens).flatMap(([name, value]) => (value ? [[`--${name}`, value]] : [])))
}

export const themeCss = (theme: Theme) => {
    const vars = Object.entries(themeVars(theme))
        .map(([name, value]) => `${name}:${value}`)
        .join(";")
    const root = `:root[data-theme="${theme.id}"]`
    return `${root}{${vars}}${theme.font ? `${root},${root} body{font-family:${theme.font}}` : ""}`
}

if (typeof document !== "undefined") {
    const style = document.createElement("style")
    style.textContent = themes
        .filter((t) => !neutral.includes(t.id))
        .map(themeCss)
        .join("\n")
    document.head.append(style)
}
