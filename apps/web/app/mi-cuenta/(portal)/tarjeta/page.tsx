import { obtenerMiTarjeta } from "@/lib/fidelizacion";
import TarjetaFidelizacion from "@/components/mi-cuenta/TarjetaFidelizacion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi tarjeta — Llita.3D" };

export default async function MiTarjetaPage() {
  const tarjeta = await obtenerMiTarjeta();

  return (
    <div>
      <h1 className="text-2xl font-bold">Mi tarjeta Llita.3D</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Junta un sello por cada pedido que recibas y gana recompensas.
      </p>

      {tarjeta ? (
        <TarjetaFidelizacion tarjeta={tarjeta} />
      ) : (
        <p className="mt-8 text-muted-foreground">No pudimos cargar tu tarjeta.</p>
      )}
    </div>
  );
}
