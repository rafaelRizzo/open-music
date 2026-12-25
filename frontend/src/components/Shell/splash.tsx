// Abertura do app: disco girando até a biblioteca carregar.
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { Disc } from "@/components/shared/glyphs"

// tempo mínimo para a animação não virar um piscar
const MIN_MS = 1100

export function Splash({ loading }: { loading: boolean }) {
    const [elapsed, setElapsed] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setElapsed(true), MIN_MS)
        return () => clearTimeout(timer)
    }, [])

    if (elapsed && !loading) return null

    return (
        <div
            role="status"
            aria-label="Abrindo o open-music"
            className="bg-background fixed inset-x-0 top-9 bottom-0 z-50 flex flex-col items-center justify-center gap-5"
        >
            <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", bounce: 0.45, duration: 0.7 }}
            >
                <Disc playing className="size-24" />
            </motion.div>
            <motion.p
                className="text-sm font-medium tracking-tight"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
            >
                open-music
            </motion.p>
        </div>
    )
}
