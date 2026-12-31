import { createRootRoute, Outlet, useRouterState } from "@tanstack/react-router"
import { useEffect, useRef, useState } from "react"
import { DragProvider } from "@/components/Library/drag-provider"
import { DialogsProvider } from "@/components/Menus/dialogs-provider"
import { LyricsPanel } from "@/components/Player/lyrics-panel"
import { NowPlaying } from "@/components/Player/now-playing"
import { PlayerBar } from "@/components/Player/player-bar"
import { QueueSheet } from "@/components/Player/queue-panel"
import { ImportBox } from "@/components/Shell/import-box"
import { Sidebar } from "@/components/Shell/sidebar"
import { Splash } from "@/components/Shell/splash"
import { TitleBar } from "@/components/Shell/title-bar"
import { EmptyRecord, Spinner } from "@/components/shared/glyphs"
import { Button } from "@/components/ui/button"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { Toaster } from "@/components/ui/sonner"
import { useLibrary } from "@/hooks/library/use-library"
import { useCacheEvents } from "@/hooks/offline/use-cache"
import { usePlayer } from "@/hooks/player/use-player"
import { useTheme } from "@/hooks/use-theme"
import { savePref } from "@/lib/prefs"
import { cn } from "@/lib/utils"

export const Route = createRootRoute({ component: RootLayout })

// pílula compacta, centralizada acima do player
const toastOptions = {
    duration: 2500,
    className:
        "!left-0 !right-0 !mx-auto !w-fit !max-w-md !gap-2 !rounded-full !border !px-4 !py-2 !text-xs !shadow-lg",
}

const sidebarKey = "sidebar-width"
// abaixo do mínimo a barra encolhe de vez para só os ícones
const sidebarMin = 160
const sidebarCompact = 56

function RootLayout() {
    const { loading, error, offline, retry } = useLibrary()
    // painel da direita: letra ou nada; a fila abre por cima e não é lembrada
    const [panel, setPanel] = useState(() => (localStorage.getItem("side-panel") === "lyrics" ? "lyrics" : ""))
    const [queueOpen, setQueueOpen] = useState(false)
    const togglePanel = (name: string) => {
        if (name === "queue") setQueueOpen((open) => !open)
        else setPanel((open) => (open === name ? "" : name))
    }
    useCacheEvents()
    const { mode } = useTheme()
    const [sidebarWidth] = useState(() => Number(localStorage.getItem(sidebarKey)) || 208)
    const [compact, setCompact] = useState(sidebarWidth < sidebarMin)

    useEffect(() => savePref("side-panel", panel), [panel])
    const [expanded, setExpanded] = useState(() => localStorage.getItem("now-playing") === "true")
    useEffect(() => savePref("now-playing", String(expanded)), [expanded])
    const { current } = usePlayer()
    // a tela grande cobre o resto: o que está atrás não recebe clique nem foco
    const covered = expanded && !!current

    // em janela estreita a letra cobre a lista: navegar (artista na barra) precisa mostrá-la
    const path = useRouterState({ select: (s) => s.location.pathname })
    const shownPath = useRef(path)
    useEffect(() => {
        if (shownPath.current !== path && window.innerWidth < 1100) setPanel("")
        shownPath.current = path
    }, [path])

    return (
        <DialogsProvider>
            <DragProvider>
                <div className="flex h-screen flex-col overflow-hidden">
                    <TitleBar />
                    <Splash loading={loading} />
                    <div className="flex min-h-0 flex-1 flex-col gap-(--gap,0.5rem) px-(--gap,0.5rem) pb-(--gap,0.5rem)">
                        <div className="relative flex min-h-0 flex-1">
                            {covered && <NowPlaying onClose={() => setExpanded(false)} />}
                            <ResizablePanelGroup className="min-h-0 flex-1" inert={covered}>
                                {/* a largura escolhida vale em pixels: maximizar a janela não a estica */}
                                <ResizablePanel
                                    className="flex"
                                    defaultSize={sidebarWidth}
                                    minSize={sidebarMin}
                                    maxSize={360}
                                    collapsible
                                    collapsedSize={sidebarCompact}
                                    groupResizeBehavior="preserve-pixel-size"
                                    onResize={({ inPixels }) => {
                                        setCompact(inPixels < sidebarMin)
                                        savePref(sidebarKey, String(Math.round(inPixels)))
                                    }}
                                >
                                    <Sidebar
                                        compact={compact}
                                        // em janela estreita o painel cobre a tela: navegar precisa mostrá-la de volta
                                        onNavigate={() => window.innerWidth < 1100 && setPanel("")}
                                    />
                                </ResizablePanel>
                                <ResizableHandle
                                    aria-label="Largura da barra lateral"
                                    className="hover:bg-border data-[separator=active]:bg-ring mx-[calc(var(--gap,0.5rem)/4)] w-[max(1px,calc(var(--gap,0.5rem)/2))] rounded-full bg-transparent transition-colors"
                                />
                                {/* a letra entra deslizando de fora: sem isto o painel ganha barra horizontal */}
                                <ResizablePanel className="flex gap-(--gap,0.5rem)" style={{ overflow: "hidden" }}>
                                    {/* em janela estreita a letra ocupa o lugar da lista */}
                                    <main
                                        className={cn(
                                            "panel flex min-w-0 flex-1 flex-col",
                                            panel && "max-[1099px]:hidden",
                                        )}
                                    >
                                        {offline ? (
                                            <div className="text-muted-foreground flex items-center justify-between border-b px-6 py-2 text-xs">
                                                {"Servidor de música fora do ar.\nTocando só o que está baixado."}
                                                <Button variant="outline" size="sm" onClick={retry}>
                                                    Reconectar
                                                </Button>
                                            </div>
                                        ) : (
                                            <ImportBox />
                                        )}
                                        {loading ? (
                                            <Spinner className="m-auto" />
                                        ) : error ? (
                                            <div className="m-auto flex flex-col items-center">
                                                <EmptyRecord title="Sem conexão com a biblioteca" hint={error} />
                                                <Button variant="outline" onClick={retry}>
                                                    Tentar de novo
                                                </Button>
                                            </div>
                                        ) : (
                                            <Outlet />
                                        )}
                                    </main>
                                    {/* só entra animado: na saída a lista já precisa do espaço todo */}
                                    {panel === "lyrics" && !covered && <LyricsPanel />}
                                </ResizablePanel>
                            </ResizablePanelGroup>
                        </div>
                        {/* a tela grande tem os próprios controles */}
                        {!covered && (
                            <PlayerBar
                                panel={queueOpen ? "queue" : panel}
                                onTogglePanel={togglePanel}
                                onExpand={() => setExpanded(true)}
                            />
                        )}
                    </div>
                    <QueueSheet open={queueOpen} onClose={() => setQueueOpen(false)} />
                    <Toaster
                        theme={mode}
                        position="bottom-center"
                        offset={{ bottom: 114 }}
                        toastOptions={toastOptions}
                    />
                </div>
            </DragProvider>
        </DialogsProvider>
    )
}
