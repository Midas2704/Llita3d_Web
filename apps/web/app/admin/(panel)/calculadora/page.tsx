import { obtenerConfiguracionCalculadora } from "@/lib/calculadora";
import CalculadoraPanel from "@/components/admin/CalculadoraPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calculadora de precio — Llita.3D" };

export default async function CalculadoraAdminPage() {
  const config = await obtenerConfiguracionCalculadora();

  return (
    <div>
      <h1 className="text-2xl font-bold">Calculadora de precio</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Estima el costo y el precio sugerido de un trabajo según el material, los gramos usados y el tiempo de
        impresión.
      </p>

      {config ? (
        <CalculadoraPanel configInicial={config} />
      ) : (
        <p className="mt-6 text-sm text-destructive">No pudimos cargar la configuración de costos.</p>
      )}
    </div>
  );
}
