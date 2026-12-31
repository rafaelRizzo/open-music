import { expect, test } from "vitest"
import { fold, formatAdded } from "./format"

test("busca ignora acento e caixa", () => {
    expect(fold("Canção do Álbum")).toBe("cancao do album")
})

test("data de adição: relativa até quatro semanas", () => {
    const now = new Date(2026, 11, 25, 12).getTime()
    const at = (days: number) => formatAdded(new Date(2026, 11, 25 - days, 23).getTime() / 1000, now)
    expect(at(0)).toBe("hoje")
    expect(at(1)).toBe("há 1 dia")
    expect(at(15)).toBe("há 2 semanas")
    expect(at(60)).toBe("26 de out. de 2026")
    expect(formatAdded(0, now)).toBe("")
})
