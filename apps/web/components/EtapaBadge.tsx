import { ETIQUETAS_ETAPA, type EtapaOportunidad } from "@/lib/estadosCrm";

const COLORES: Record<EtapaOportunidad, string> = {
  NUEVO: "bg-surface-elevated text-foreground/90",
  CONTACTADO: "bg-warning/15 text-warning",
  COTIZANDO: "bg-primary/15 text-primary",
  GANADA: "bg-success/15 text-success",
  PERDIDA: "bg-destructive/15 text-destructive",
};

export default function EtapaBadge({ etapa }: { etapa: EtapaOportunidad }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${COLORES[etapa]}`}
    >
      {ETIQUETAS_ETAPA[etapa]}
    </span>
  );
}
