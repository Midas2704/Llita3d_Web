import { obtenerSesionStaff } from "@/lib/session";
import { obtenerConfiguracionPuntosAdmin, obtenerRankingPuntos } from "@/lib/puntos";
import PuntosPanel from "@/components/admin/PuntosPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Puntos y recompensas — Llita.3D" };

export default async function PuntosAdminPage() {
  const sesion = await obtenerSesionStaff();
  const puedeEditar = sesion ? ["SUPERADMIN", "COMERCIAL"].includes(sesion.rol) : false;
  const [config, ranking] = await Promise.all([obtenerConfiguracionPuntosAdmin(), obtenerRankingPuntos()]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Puntos y recompensas</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Cada pedido pagado acumula puntos según la tasa configurada, y los clientes pueden canjearlos como
        descuento al comprar en la tienda.
      </p>

      {config ? (
        <PuntosPanel configInicial={config} rankingInicial={ranking} puedeEditar={puedeEditar} />
      ) : (
        <p className="mt-6 text-sm text-destructive">No pudimos cargar la configuración de puntos.</p>
      )}
    </div>
  );
}
