// Providers e router em hash (o webview não tem servidor para rotas).
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createHashHistory, createRouter, RouterProvider } from "@tanstack/react-router"
import { MotionConfig } from "motion/react"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { ErrorScreen } from "@/components/Shell/error-screen"
import { TooltipProvider } from "@/components/ui/tooltip"
import { PlayerProvider } from "@/hooks/player/use-player"
import { initBrowserMenu } from "@/lib/browser-menu"
import { watchMinimised } from "@/lib/idle"
import { savePref } from "@/lib/prefs"
import { initTitleCase } from "@/lib/title-case"
import { initZoomLimit } from "@/lib/zoom"
import { routeTree } from "./routeTree.gen"

// tudo é local: sem retry nem refetch automático
const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, staleTime: Number.POSITIVE_INFINITY } },
})
// reabre na tela em que estava
window.location.hash = localStorage.getItem("route") ?? ""
const router = createRouter({ routeTree, history: createHashHistory(), defaultErrorComponent: ErrorScreen })

router.subscribe("onResolved", ({ toLocation }) => savePref("route", toLocation.pathname))

declare module "@tanstack/react-router" {
    interface Register {
        router: typeof router
    }
}

initBrowserMenu()
initTitleCase()
initZoomLimit()
watchMinimised()

createRoot(document.getElementById("root") as HTMLElement).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <MotionConfig reducedMotion="user">
                <TooltipProvider delay={100}>
                    <PlayerProvider>
                        <RouterProvider router={router} />
                    </PlayerProvider>
                </TooltipProvider>
            </MotionConfig>
        </QueryClientProvider>
    </StrictMode>,
)
