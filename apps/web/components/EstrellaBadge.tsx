import { Star } from "lucide-react";

export default function EstrellaBadge({ promedio, total }: { promedio: number; total: number }) {
  if (total === 0) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning">
      <Star size={12} fill="currentColor" strokeWidth={0} />
      {promedio.toFixed(1)}
      <span className="font-normal text-muted-foreground">({total})</span>
    </span>
  );
}
