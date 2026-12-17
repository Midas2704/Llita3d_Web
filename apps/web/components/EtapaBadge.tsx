import { ETIQUETAS_ETAPA, type EtapaOportunidad } from "@/lib/estadosCrm";

const COLORES: Record<EtapaOportunidad, string> = {
  NUEVO: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  CONTACTADO: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  COTIZANDO: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  GANADA: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  PERDIDA: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export default function EtapaBadge({ etapa }: { etapa: EtapaOportunidad }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${COLORES[etapa]}`}>
      {ETIQUETAS_ETAPA[etapa]}
    </span>
  );
}
