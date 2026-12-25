// Estado do cache e do download offline, atualizado por evento do Go.
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { CacheStatus, ClearCache, SetCacheLimit, SetOffline } from "@wails/go/app/App"
import { EventsOn } from "@wails/runtime/runtime"
import { useEffect } from "react"
import { toast } from "sonner"
import { errorMessage } from "@/lib/format"

const cacheKey = ["cache"] as const

export function useCache() {
    const { data } = useQuery({ queryKey: cacheKey, queryFn: CacheStatus })

    const setOffline = async (playlistId: string, on: boolean) => {
        try {
            await SetOffline(playlistId, on)
            toast.success(on ? "Baixando para ouvir offline" : "Download removido")
        } catch (err) {
            toast.error(errorMessage(err))
        }
    }

    return {
        status: data,
        // até saber, esconde: melhor o botão aparecer depois do que sumir
        canDownload: data?.local === false,
        cached: new Set(data?.cached),
        isOffline: (playlistId: string) => !!data?.offlinePlaylists.includes(playlistId),
        setOffline,
        clear: () => ClearCache(),
        setLimit: (bytes: number) => SetCacheLimit(bytes).catch((err) => toast.error(errorMessage(err))),
    }
}

// uma assinatura só para o app inteiro
export function useCacheEvents() {
    const client = useQueryClient()
    useEffect(() => EventsOn("cache:changed", () => client.invalidateQueries({ queryKey: cacheKey })), [client])
}
