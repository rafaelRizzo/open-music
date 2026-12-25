// Menu do navegador no botão direito: só nos campos de texto (colar).
// Fora deles o Wails já esconde no .exe; no `wails dev` ele mostraria.
export const initBrowserMenu = () =>
    document.addEventListener("contextmenu", (e) => {
        if (!(e.target as Element).closest("input, textarea")) e.preventDefault()
    })
