import { listarTarifasAdmin } from "@/lib/tarifas";
import TarifasAdminLista from "./TarifasAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tarifario — Llita.3D" };

export default async function TarifasAdminPage() {
  const tarifas = await listarTarifasAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Tarifario base</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Define tus precios base por categoría, con rangos de cantidad, unidad y condiciones especiales.
        Las tarifas activas se muestran en la web pública (/tarifas).
      </p>

      <TarifasAdminLista tarifasIniciales={tarifas} />
    </div>
  );
}
