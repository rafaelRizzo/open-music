// Edição de título, artista e álbum.
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { TextInput } from "@/components/shared/form/text-input"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { type Track, type TrackForm, trackSchema, useLibrary } from "@/hooks/library/use-library"
import type { TrackEditDialogProps } from "./types"

const labels = { title: "Título", artist: "Artista", album: "Álbum" } as const

function TrackEditForm({ track, onDone }: { track: Track; onDone: () => void }) {
    const { updateTrack } = useLibrary()
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<TrackForm>({
        resolver: zodResolver(trackSchema),
        defaultValues: { title: track.title, artist: track.artist, album: track.album },
    })

    return (
        <form
            noValidate
            onSubmit={handleSubmit(async (form) => {
                if (await updateTrack(track.id, form)) onDone()
            })}
        >
            <FieldGroup>
                {(Object.keys(labels) as (keyof TrackForm)[]).map((name) => (
                    <Field key={name}>
                        <FieldLabel htmlFor={name}>{labels[name]}</FieldLabel>
                        <TextInput id={name} aria-invalid={!!errors[name]} {...register(name)} />
                        <FieldError errors={[errors[name]]} />
                    </Field>
                ))}
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Salvando..." : "Salvar"}
                </Button>
            </FieldGroup>
        </form>
    )
}

export function TrackEditDialog({ open, onOpenChange, track }: TrackEditDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Editar música</DialogTitle>
                    <DialogDescription>A letra é buscada com estes dados.</DialogDescription>
                </DialogHeader>
                {track && <TrackEditForm key={track.id} track={track} onDone={() => onOpenChange(false)} />}
            </DialogContent>
        </Dialog>
    )
}
