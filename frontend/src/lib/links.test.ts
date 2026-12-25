import { expect, test } from "vitest"
import { listKind } from "./links"

test("só pergunta quando há um vídeo e uma lista", () => {
    expect(listKind("https://www.youtube.com/watch?v=a&list=RDa&start_radio=1")).toBe("mix")
    expect(listKind("https://youtu.be/a?list=PLx")).toBe("playlist")
    expect(listKind("https://www.youtube.com/watch?v=a")).toBeNull()
    expect(listKind("https://www.youtube.com/playlist?list=PLx")).toBeNull()
})
