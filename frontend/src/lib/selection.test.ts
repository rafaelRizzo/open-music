import { expect, test } from "vitest"
import { togglePicked } from "./selection"

const ids = ["a", "b", "c", "d"]

test("marca, desmarca e pega intervalo nos dois sentidos", () => {
    expect([...togglePicked(new Set(), ids, "b", null)]).toEqual(["b"])
    expect([...togglePicked(new Set(["b"]), ids, "b", null)]).toEqual([])
    expect([...togglePicked(new Set(["c"]), ids, "a", "c")].sort()).toEqual(["a", "b", "c"])
    // a âncora sumiu com o filtro: vale como clique simples
    expect([...togglePicked(new Set(), ids, "d", "x")]).toEqual(["d"])
})
