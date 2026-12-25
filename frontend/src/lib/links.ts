// Separa os links colados: colar várias linhas num campo de texto pode emendar tudo.
export const splitLinks = (text: string) =>
    [...new Set(text.split(/\s+|(?=https?:\/\/)/))].filter((l) => /^https?:\/\/[^/]+\..+/.test(l))

// vídeo aberto dentro de uma lista: dá para baixar só ele ou tudo
export const listKind = (link: string): "mix" | "playlist" | null => {
    const url = URL.parse(link)
    const list = url?.searchParams.get("list")
    if (!url || !list || !(url.searchParams.has("v") || url.hostname === "youtu.be")) return null
    return list.startsWith("RD") ? "mix" : "playlist"
}

// capa do vídeo, para reconhecer o link antes de baixar
export const thumbnail = (link: string) => {
    const url = URL.parse(link)
    if (!url) return null
    let id: string | null | undefined
    if (url.hostname === "youtu.be") id = url.pathname.slice(1)
    else if (/(^|\.)youtube\.com$/.test(url.hostname)) {
        id = url.searchParams.get("v") ?? url.pathname.match(/^\/shorts\/([^/]+)/)?.[1]
    }
    return id && /^[\w-]{11}$/.test(id) ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null
}
