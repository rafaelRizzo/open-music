import { describe, expect, it, test } from "vitest"
import { formatTime } from "./format"
import { splitLinks, thumbnail } from "./links"
import { activeLine, estimateLines, parseLrc } from "./lrc"
import { parsePlayerState } from "./player-state"
import { buildQueue, insertAfter, neighbor } from "./queue"
import { parseRecent, pushRecent } from "./recent"
import { nextSort, sortTracks } from "./sort"
import { themeCss, themes } from "./themes"
import { zoomBlocked } from "./zoom"

describe("queue", () => {
    it("shuffle mantém a atual na frente e todos os ids", () => {
        const q = buildQueue(["a", "b", "c", "d"], "c", true)
        expect(q[0]).toBe("c")
        expect([...q].sort()).toEqual(["a", "b", "c", "d"])
    })
    it("vizinho pula removidos e para nas pontas", () => {
        const exists = (id: string) => id !== "b"
        expect(neighbor(["a", "b", "c"], "a", 1, exists)).toBe("c")
        expect(neighbor(["a", "b", "c"], "c", 1, exists)).toBeNull()
        expect(neighbor(["a", "b", "c"], "a", -1, exists)).toBeNull()
    })
})

test("fila: a seguir entra na frente, adicionar entra depois das já postas", () => {
    const added = new Set(["x"])
    expect(insertAfter(["a", "b", "c"], "x", "a")).toEqual(["a", "x", "b", "c"])
    expect(insertAfter(["a", "x", "b", "c"], "c", "a", added)).toEqual(["a", "x", "c", "b"])
})

test("thumbnail: só vídeo do YouTube", () => {
    expect(thumbnail("https://www.youtube.com/watch?v=hSBXhx3f7-s&list=RD1")).toContain("/vi/hSBXhx3f7-s/")
    expect(thumbnail("https://youtu.be/hSBXhx3f7-s?t=1")).toContain("/vi/hSBXhx3f7-s/")
    expect(thumbnail("https://notyoutube.com/watch?v=hSBXhx3f7-s")).toBeNull()
})

test("zoom: para nos limites, e sempre deixa voltar", () => {
    expect(zoomBlocked(1.25, -100)).toBe(true)
    expect(zoomBlocked(1.25, 100)).toBe(false)
    expect(zoomBlocked(0.8, 100)).toBe(true)
    expect(zoomBlocked(1, -100)).toBe(false)
})

test("letra: tempo com dois pontos e estimativa por tamanho do verso", () => {
    expect(parseLrc("[00:01:50]a")[0].time).toBe(1.5)
    const lines = estimateLines("curta\n\numa linha bem mais comprida\nfim", 100)
    expect(lines.map((l) => l.text)).toEqual(["curta", "uma linha bem mais comprida", "fim"])
    expect(lines[0].time).toBe(5)
    expect(lines[2].time - lines[1].time).toBeGreaterThan(lines[1].time - lines[0].time)
    expect(lines[2].time).toBeLessThan(95)
})

test("recentes: a mais nova primeiro, sem repetir, com limite", () => {
    expect(pushRecent(["a", "b", "c"], "b", 3)).toEqual(["b", "a", "c"])
    expect(pushRecent(["a", "b"], "c", 2)).toEqual(["c", "a"])
    expect(parseRecent("lixo")).toEqual([])
    expect(parseRecent('["a",1]')).toEqual(["a"])
})

describe("lrc", () => {
    it("lê tempos repetidos e acha a linha ativa", () => {
        const lines = parseLrc("[ar:x]\n[00:10.50][00:30.00]refrão\n[00:20.00]verso")
        expect(lines.map((l) => l.time)).toEqual([10.5, 20, 30])
        expect(activeLine(lines, 5)).toBe(-1)
        expect(activeLine(lines, 25)).toBe(1)
    })
    it("formata tempo", () => expect(formatTime(65.9)).toBe("1:05"))
})

test("splitLinks separa, ignora lixo e repetidos", () => {
    expect(splitLinks("https://a.com/1 https://a.com/2\nhttps://a.com/1https://a.com/3 oi")).toEqual([
        "https://a.com/1",
        "https://a.com/2",
        "https://a.com/3",
    ])
})

test("ordenação: ciclo do clique e álbum vazio no fim", () => {
    const newest = nextSort(null, "addedAt")
    expect(newest).toEqual({ key: "addedAt", desc: true })
    expect(nextSort(newest, "addedAt")).toEqual({ key: "addedAt", desc: false })
    expect(nextSort(nextSort(newest, "addedAt"), "addedAt")).toBeNull()

    const tracks = [{ album: "" }, { album: "b" }, { album: "A" }] as Parameters<typeof sortTracks>[0]
    expect(sortTracks(tracks, { key: "album", desc: false }).map((t) => t.album)).toEqual(["A", "b", ""])
    expect(sortTracks(tracks, { key: "album", desc: true }).map((t) => t.album)).toEqual(["b", "A", ""])
})

test("estado do player: lixo e volume inválido caem no padrão", () => {
    expect(parsePlayerState("{").volume).toBe(1)
    expect(parsePlayerState(null).trackId).toBeNull()
    expect(parsePlayerState('{"volume":7,"speed":1.5}')).toMatchObject({ volume: 1, speed: 1.5 })
})

test("temas: ids únicos e forma vira token", () => {
    expect(new Set(themes.map((t) => t.id)).size).toBe(themes.length)
    expect(themes.length).toBe(30)
    const terminal = themes.find((t) => t.id === "terminal")
    expect(terminal && themeCss(terminal)).toContain("--radius:0px")
})
