// Mostra a lista em páginas: a próxima entra quando o fim chega perto da tela.
import { useCallback, useState } from "react"

export const pageSize = 100

export function useInfiniteScroll(total: number, resetKey: string) {
    const [page, setPage] = useState({ key: resetKey, count: pageSize })
    // filtro novo volta para a primeira página
    const count = page.key === resetKey ? page.count : pageSize

    // ref de callback: o observador nasce e morre junto com o marcador
    const sentinel = useCallback(
        (node: HTMLElement | null) => {
            if (!node) return
            const observer = new IntersectionObserver(
                ([entry]) => entry.isIntersecting && setPage({ key: resetKey, count: count + pageSize }),
                { rootMargin: "400px" },
            )
            observer.observe(node)
            return () => observer.disconnect()
        },
        [count, resetKey],
    )

    // carrega até o item n, para dar para rolar até ele
    const reveal = (n: number) => {
        if (n > count) setPage({ key: resetKey, count: Math.ceil(n / pageSize) * pageSize })
    }

    return { count, hasMore: count < total, sentinel, reveal }
}
