// Versão nova do app: consulta uma vez ao abrir e instala no clique.
import { useMutation, useQuery } from "@tanstack/react-query"
import { CheckUpdate, InstallUpdate } from "@wails/go/app/App"
import { BrowserOpenURL } from "@wails/runtime/runtime"
import { toast } from "sonner"
import { errorMessage } from "@/lib/format"

export function useUpdate() {
    const query = useQuery({ queryKey: ["update"], queryFn: CheckUpdate })
    const install = useMutation({
        mutationKey: ["install-update"],
        mutationFn: InstallUpdate,
        onError: (err) => toast.error(errorMessage(err)),
    })
    const status = query.data

    return {
        status,
        checking: query.isFetching,
        installing: install.isPending,
        check: async () => {
            const { data, error } = await query.refetch()
            if (error) toast.error(errorMessage(error))
            else if (!data?.available) toast.success("O app está atualizado")
        },
        apply: () => (status?.canInstall ? install.mutate() : BrowserOpenURL(status?.page ?? "")),
    }
}
