// Criar (já com a faixa escolhida) ou renomear playlist.
import { zodResolver } from "@hookform/resolvers/zod"
import { useNavigate } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { TextInput } from "@/components/shared/form/text-input"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { type Playlist, type PlaylistForm, playlistSchema, type Track, useLibrary } from "@/hooks/library/use-library"
import { unpick } from "@/lib/selection"

type Props = {
    open: boolean
    onOpenChange: (open: boolean) => void
    playlist: Playlist | null // presente = renomear
    tracks: Track[] // entram na playlist criada
}

function PlaylistNameForm({ playlist, tracks, onDone }: Pick<Props, "playlist" | "tracks"> & { onDone: () => void }) {
    const { createPlaylist, renamePlaylist, setPlaylistTracks } = useLibrary()
    const navigate = useNavigate()
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<PlaylistForm>({ resolver: zodResolver(playlistSchema), defaultValues: { name: playlist?.name ?? "" } })

    const save = async (form: PlaylistForm) => {
        if (playlist) {
            if (await renamePlaylist(playlist.id, form)) onDone()
            return
        }
        const id = await createPlaylist(form)
        if (!id) return
        const ids = tracks.map((t) => t.id)
        if (ids.length && (await setPlaylistTracks(id, ids))) unpick(ids)
        onDone()
        // criada vazia: abre. Vinda de uma seleção, fica onde está
        if (!ids.length) navigate({ to: "/playlists/$id", params: { id } })
    }

    return (
        <form noValidate onSubmit={handleSubmit(save)}>
            <FieldGroup>
                <Field>
                    <FieldLabel htmlFor="name">Nome</FieldLabel>
                    <TextInput id="name" autoFocus aria-invalid={!!errors.name} {...register("name")} />
                    <FieldError errors={[errors.name]} />
                </Field>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Salvando..." : playlist ? "Renomear" : "Criar playlist"}
                </Button>
            </FieldGroup>
        </form>
    )
}

export function PlaylistDialog({ open, onOpenChange, playlist, tracks }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{playlist ? "Renomear playlist" : "Nova playlist"}</DialogTitle>
                    <DialogDescription>
                        {playlist
                            ? "Escolha o novo nome.\nAs músicas continuam as mesmas."
                            : tracks.length === 1
                              ? `"${tracks[0].title}" já entra na playlist nova.`
                              : tracks.length
                                ? `${tracks.length} músicas já entram na playlist nova.`
                                : "Escolha um nome para a playlist."}
                    </DialogDescription>
                </DialogHeader>
                <PlaylistNameForm
                    key={playlist?.id ?? (tracks.map((t) => t.id).join() || "new")}
                    playlist={playlist}
                    tracks={tracks}
                    onDone={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    )
}
