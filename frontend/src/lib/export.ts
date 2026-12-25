// Salvar em pasta: escolhe o destino, acompanha o andamento num toast e oferece abrir a pasta.
import { CancelExport, ChooseFolder, DefaultFolder, Export, OpenFolder } from "@wails/go/app/App"
import { EventsOn } from "@wails/runtime/runtime"
import { toast } from "sonner"
import { errorMessage, plural } from "@/lib/format"
import { savePref } from "@/lib/prefs"

export const exportDirKey = "export-dir"
export const exportMp3Key = "export-mp3"

export const exportDir = async () => localStorage.getItem(exportDirKey) || (await DefaultFolder())

export const chooseExportDir = async () => {
    const dir = await ChooseFolder(await exportDir())
    if (dir) savePref(exportDirKey, dir)
    return dir
}

export const openFolder = (dir: string) => OpenFolder(dir).catch((err) => toast.error(errorMessage(err)))

// playlistId vazio salva tudo
export const exportToFolder = async (playlistId = "") => {
    const id = "export"
    let off = () => {}
    try {
        const dir = await exportDir()
        const cancel = { label: "Cancelar", onClick: () => CancelExport() }
        toast.loading("Preparando...", { id, description: dir, cancel })
        off = EventsOn("export:progress", (done: number, total: number) =>
            toast.loading(`Salvando ${done} de ${total}`, { id, description: dir, cancel }),
        )
        const res = await Export(dir, playlistId, localStorage.getItem(exportMp3Key) === "true")
        const kept = res.kept ? ` (${res.kept} já estavam lá)` : ""
        const show = res.warning ? toast.warning : toast.success
        show(`${plural(res.saved, "música")} na pasta${kept}`, {
            id,
            description: res.warning ? `${res.dir}\n${res.warning}` : res.dir,
            action: { label: "Abrir pasta", onClick: () => openFolder(res.dir) },
            cancel: undefined,
            duration: res.warning ? Number.POSITIVE_INFINITY : 15000,
        })
    } catch (err) {
        toast.error(errorMessage(err), { id, description: undefined, cancel: undefined })
    } finally {
        off()
    }
}
