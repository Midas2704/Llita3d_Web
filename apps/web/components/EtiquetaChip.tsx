// Chip de color para una etiqueta libre de pedido (evento/club/campaña). El
// color se deriva del texto (hash simple) para que la misma etiqueta siempre
// se vea igual, sin necesitar guardar un color aparte.
const PALETA = [
  "bg-primary/15 text-primary",
  "bg-accent/15 text-accent",
  "bg-success/15 text-success",
  "bg-warning/15 text-warning",
  "bg-destructive/15 text-destructive",
  "bg-muted text-foreground/90",
];

function colorPara(etiqueta: string) {
  let hash = 0;
  for (let i = 0; i < etiqueta.length; i++) {
    hash = (hash * 31 + etiqueta.charCodeAt(i)) >>> 0;
  }
  return PALETA[hash % PALETA.length];
}

export default function EtiquetaChip({
  etiqueta,
  onRemove,
}: {
  etiqueta: string;
  onRemove?: () => void;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${colorPara(etiqueta)}`}
    >
      {etiqueta}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Quitar etiqueta ${etiqueta}`}
          className="rounded-full p-0.5 hover:bg-black/10"
        >
          ×
        </button>
      )}
    </span>
  );
}
