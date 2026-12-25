// Vite: rotas file-based do TanStack Router, Tailwind v4 e alias "@".
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
    build: { chunkSizeWarningLimit: 900 },
    plugins: [tanstackRouter({ target: "react", autoCodeSplitting: true }), react(), tailwindcss()],
    resolve: { alias: { "@": resolve(import.meta.dirname, "./src"), "@wails": resolve(import.meta.dirname, "./wailsjs") } },
    test: { environment: "node" },
})
