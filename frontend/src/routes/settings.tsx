import { createFileRoute, Link } from "@tanstack/react-router"
import type { ReactNode } from "react"
import { DownloadPicker } from "@/components/Settings/download-picker"
import { ExportPicker } from "@/components/Settings/export-picker"
import { ThemePicker } from "@/components/Settings/theme-picker"
import { TitleCasePicker } from "@/components/Settings/title-case-picker"
import { UpdateSection } from "@/components/Settings/update-section"
import { Spinner } from "@/components/shared/glyphs"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { useLibrary } from "@/hooks/library/use-library"
import { useCache } from "@/hooks/offline/use-cache"
import { useTheme } from "@/hooks/use-theme"
import { browserMenuEnabled, setBrowserMenu } from "@/lib/browser-menu"
import { formatBytes } from "@/lib/format"
import { isMac } from "@/lib/platform"
import { savePref } from "@/lib/prefs"

export const Route = createFileRoute("/settings")({ component: SettingsPage })

const limits = [100, 200, 500, 1024].map((mb) => mb * 1024 ** 2)

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
    return (
        <div className="rounded-lg border">
            <div className="space-y-1 border-b px-4 py-3">
                <h2 className="text-base font-semibold tracking-tight">{title}</h2>
                <p className="text-muted-foreground text-xs">{hint}</p>
            </div>
            <div className="space-y-3 p-4">{children}</div>
        </div>
    )
}

function SettingsPage() {
    const { playlists } = useLibrary()
    const { status, isOffline, setOffline, setLimit, clear } = useCache()
    const { theme, setTheme } = useTheme()
    const downloaded = playlists.filter((p) => isOffline(p.id))

    if (!status) return <Spinner className="m-auto" />

    return (
        <ScrollArea className="min-h-0 flex-1">
            <section className="space-y-3 p-6">
                <h1 className="pb-1 text-3xl font-semibold tracking-tighter">Configurações</h1>

                <Section
                    title="Download"
                    hint={"Vale para as próximas importações.\nBaixa com yt-dlp e converte com ffmpeg."}
                >
                    <DownloadPicker />
                </Section>

                <Section
                    title="Nome das músicas"
                    hint={"Como o título aparece no app.\nNão altera o que está salvo nem os arquivos."}
                >
                    <TitleCasePicker />
                </Section>

                <Section
                    title="Salvar em pasta"
                    hint={
                        "Cópias com nome legível, uma subpasta por playlist.\nO que já está na pasta não é gravado de novo."
                    }
                >
                    <ExportPicker />
                </Section>

                {!status.local && (
                    <Section
                        title="Cache automático"
                        hint={
                            "Guarda o início do que você ouviu e as capas, para tocar mais rápido.\nApaga o antigo sozinho."
                        }
                    >
                        <div className="flex items-center justify-between text-xs tabular-nums">
                            <span>
                                {formatBytes(status.autoBytes)} usados de {formatBytes(status.limitBytes)}
                            </span>
                            <Button variant="outline" size="sm" disabled={!status.autoBytes} onClick={clear}>
                                Limpar cache
                            </Button>
                        </div>
                        <fieldset className="flex items-center gap-2">
                            <legend className="sr-only">Limite do cache</legend>
                            <span className="text-muted-foreground text-xs">Limite</span>
                            {limits.map((bytes) => (
                                <Button
                                    key={bytes}
                                    size="sm"
                                    variant={bytes === status.limitBytes ? "secondary" : "ghost"}
                                    aria-pressed={bytes === status.limitBytes}
                                    onClick={() => setLimit(bytes)}
                                >
                                    {formatBytes(bytes)}
                                </Button>
                            ))}
                        </fieldset>
                    </Section>
                )}

                {/* no macOS fechar sempre esconde o app, e não há bandeja */}
                {!isMac && (
                    <Section
                        title="Ao fechar"
                        hint={
                            "A música continua tocando com a janela fechada.\nPara sair, botão direito no ícone e Sair."
                        }
                    >
                        <div className="flex items-center justify-between gap-4 text-xs">
                            <label htmlFor="close-to-tray">Ir para a bandeja em vez de fechar</label>
                            <Switch
                                id="close-to-tray"
                                defaultChecked={localStorage.getItem("close-to-tray") === "true"}
                                // sem atraso: o X pode vir logo em seguida
                                onCheckedChange={(on) => savePref("close-to-tray", String(on), 0)}
                            />
                        </div>
                    </Section>
                )}

                <UpdateSection Section={Section} />

                <Section title="Modo desenvolvedor" hint="O inspetor também abre com Ctrl+Shift+F12.">
                    <div className="flex items-center justify-between gap-4 text-xs">
                        <label htmlFor="browser-menu">Botão direito com Inspecionar, Atualizar e Imprimir</label>
                        <Switch
                            id="browser-menu"
                            defaultChecked={browserMenuEnabled()}
                            onCheckedChange={setBrowserMenu}
                        />
                    </div>
                </Section>

                {!status.local && (
                    <Section
                        title="Offline"
                        hint={`Músicas inteiras baixadas neste PC: ${formatBytes(status.offlineBytes)}.`}
                    >
                        {downloaded.length === 0 ? (
                            <p className="text-muted-foreground text-xs">Nenhuma playlist baixada.</p>
                        ) : (
                            <ul className="space-y-1">
                                {downloaded.map((p) => (
                                    <li key={p.id} className="flex items-center justify-between text-xs">
                                        <Link
                                            to="/playlists/$id"
                                            params={{ id: p.id }}
                                            className="truncate hover:underline"
                                        >
                                            {p.name}
                                        </Link>
                                        <Button variant="ghost" size="sm" onClick={() => setOffline(p.id, false)}>
                                            Remover download
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                )}

                {/* por último: a grade de temas é alta e empurraria o resto */}
                <Section title="Tema" hint="Vale para este computador.">
                    <ThemePicker selected={theme} onSelect={setTheme} />
                </Section>
            </section>
        </ScrollArea>
    )
}
