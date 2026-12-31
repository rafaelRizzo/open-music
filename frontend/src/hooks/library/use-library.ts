// Biblioteca: query única e mutations. O Go devolve a biblioteca inteira a cada mudança.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import * as api from "@wails/go/app/App"
import type { library } from "@wails/go/models"
import { toast } from "sonner"
import { z } from "zod"
import { errorMessage } from "@/lib/format"

export type Track = library.Track
export type Playlist = library.Playlist

export const trackSchema = z.object({
    title: z.string().trim().min(1, "Informe o título"),
    artist: z.string().trim(),
    album: z.string().trim(),
})
export type TrackForm = z.infer<typeof trackSchema>

export const playlistSchema = z.object({ name: z.string().trim().min(1, "Dê um nome à playlist") })
export type PlaylistForm = z.infer<typeof playlistSchema>

export const libraryKey = ["library"] as const

// à parte de useLibrary: cada linha da lista usa só isto, sem assinar a biblioteca inteira
export function useToggleFavorite() {
    const client = useQueryClient()
    const { mutate } = useMutation({
        mutationFn: api.ToggleFavorite,
        scope: { id: "library" },
        // o coração responde na hora; a gravação no S3 pode demorar
        onMutate: (id) =>
            client.setQueryData<library.Library>(libraryKey, (old) =>
                old
                    ? ({
                          ...old,
                          tracks: old.tracks.map((t) => (t.id === id ? { ...t, favorite: !t.favorite } : t)),
                      } as library.Library)
                    : old,
            ),
        onSuccess: (library) => client.setQueryData(libraryKey, library),
        onError: (err) => {
            toast.error(errorMessage(err))
            client.invalidateQueries({ queryKey: libraryKey })
        },
    })
    return mutate
}

export function useLibrary() {
    const toggleFavorite = useToggleFavorite()
    const client = useQueryClient()
    const query = useQuery({ queryKey: libraryKey, queryFn: api.Library })
    const mutation = useMutation({
        mutationFn: (action: () => Promise<library.Library>) => action(),
        // uma mutation por vez: respostas fora de ordem não sobrescrevem a biblioteca
        scope: { id: "library" },
        onSuccess: (library) => client.setQueryData(libraryKey, library),
        onError: (err) => toast.error(errorMessage(err)),
    })
    const run = (action: () => Promise<library.Library>) =>
        mutation.mutateAsync(action).then(
            () => true,
            () => false,
        )

    return {
        tracks: query.data?.tracks ?? [],
        playlists: query.data?.playlists ?? [],
        loading: query.isLoading,
        error: query.error ? errorMessage(query.error) : null,
        retry: () => query.refetch(),
        toggleFavorite,
        updateTrack: (id: string, f: TrackForm) => run(() => api.UpdateTrack(id, f.title, f.artist, f.album)),
        deleteTracks: (ids: string[]) => run(() => api.DeleteTracks(ids)),
        setFavorite: (ids: string[], on: boolean) => run(() => api.SetFavorite(ids, on)),
        offline: !!query.data?.offline,
        // devolve o id criado, ou null se falhou
        createPlaylist: (f: PlaylistForm) =>
            mutation
                .mutateAsync(() => api.CreatePlaylist(f.name))
                .then((library) => library.playlists.at(-1)?.id ?? null)
                .catch(() => null),
        renamePlaylist: (id: string, f: PlaylistForm) => run(() => api.RenamePlaylist(id, f.name)),
        deletePlaylist: (id: string) => run(() => api.DeletePlaylist(id)),
        chooseTrackCover: (id: string) => run(() => api.ChooseTrackCover(id)),
        choosePlaylistCover: (id: string) => run(() => api.ChoosePlaylistCover(id)),
        removePlaylistCover: (id: string) => run(() => api.RemovePlaylistCover(id)),
        setPlaylistTracks: (id: string, trackIds: string[]) => run(() => api.SetPlaylistTracks(id, trackIds)),
    }
}
