// Pasta de destino das cópias para pendrive.
import { FolderOpen } from "lucide-react"
import { useEffect, useState } from "react"
import { Tip } from "@/components/shared/tip"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { chooseExportDir, exportDir, exportMp3Key, exportToFolder, openFolder } from "@/lib/export"
import { savePref } from "@/lib/prefs"

export function ExportPicker() {
    const [dir, setDir] = useState("")
    useEffect(() => {
        exportDir().then(setDir)
    }, [])
    const choose = async () => setDir((await chooseExportDir()) || dir)

    return (
        <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
                <h3 className="font-medium">Local dos arquivos</h3>
                <div className="bg-muted/40 flex items-center gap-1 rounded-lg border p-1 pl-3">
                    <p className="min-w-0 flex-1 truncate font-mono">{dir}</p>
                    <Tip label="Abrir no Explorador">
                        <Button variant="ghost" size="icon-sm" aria-label="Abrir pasta" onClick={() => openFolder(dir)}>
                            <FolderOpen />
                        </Button>
                    </Tip>
                    <Button variant="outline" size="sm" onClick={choose}>
                        Trocar
                    </Button>
                </div>
            </div>
            <div className="flex items-center justify-between gap-4">
                <label htmlFor="export-mp3" className="space-y-0.5">
                    <span className="block font-medium">Converter para MP3</span>
                    <span className="text-muted-foreground block">Para som de carro antigo.</span>
                </label>
                <Switch
                    id="export-mp3"
                    defaultChecked={localStorage.getItem(exportMp3Key) === "true"}
                    onCheckedChange={(on) => savePref(exportMp3Key, String(on))}
                />
            </div>
            <Button size="sm" onClick={() => exportToFolder()}>
                Salvar todas as músicas
            </Button>
        </div>
    )
}
