// Entrada: traz as escolhas salvas e só então carrega o app, que as lê ao ser importado.
import { loadPrefs } from "@/lib/prefs"
import "./index.css"

// sem o arquivo de preferências o app abre mesmo assim
loadPrefs()
    .catch(console.error)
    .then(() => import("./app"))
