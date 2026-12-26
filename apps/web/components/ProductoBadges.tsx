// Badges apilados en la esquina superior izquierda de las cards de catálogo
// y tienda: "Nuevo" (creado hace menos de 30 días), "Popular" (top 3 más
// pedidos), "Stock bajo" y "Agotado" (solo tienda, calculado desde stock/estado).
// Los valores ya vienen calculados desde el backend (ver ProductoResponse/
// ProductoTiendaResponse en apps/api): este componente solo los pinta.
export default function ProductoBadges({
  esNuevo,
  esPopular,
  agotado,
  stockBajo,
}: {
  esNuevo?: boolean;
  esPopular?: boolean;
  agotado?: boolean;
  stockBajo?: boolean;
}) {
  if (!esNuevo && !esPopular && !agotado && !stockBajo) return null;

  return (
    <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
      {esNuevo && (
        <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground shadow">
          Nuevo
        </span>
      )}
      {esPopular && (
        <span className="rounded-full bg-success px-2 py-0.5 text-xs font-bold text-success-foreground shadow">
          Popular
        </span>
      )}
      {agotado ? (
        <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground shadow">
          Agotado
        </span>
      ) : (
        stockBajo && (
          <span className="rounded-full bg-warning px-2 py-0.5 text-xs font-bold text-warning-foreground shadow">
            Stock bajo
          </span>
        )
      )}
    </div>
  );
}
