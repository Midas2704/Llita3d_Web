import { obtenerConfigFidelizacionAdmin, listarTarjetasAdmin } from "@/lib/fidelizacion";
import FidelizacionPanel from "@/components/admin/FidelizacionPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fidelización — Llita.3D" };

export default async function FidelizacionAdminPage() {
  const configuracion = await obtenerConfigFidelizacionAdmin();
  const tarjetas = await listarTarjetasAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Tarjeta de fidelización</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Un sello por cada pedido entregado. Al completar la tarjeta, el cliente gana una recompensa.
      </p>

      {configuracion ? (
        <FidelizacionPanel configInicial={configuracion} tarjetasIniciales={tarjetas} />
      ) : (
        <p className="mt-6 text-sm text-destructive">No pudimos cargar la configuración.</p>
      )}
    </div>
  );
}
