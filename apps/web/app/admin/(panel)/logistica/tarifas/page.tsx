import Link from "next/link";
import { listarTarifasEnvio } from "@/lib/tarifasEnvio";
import TarifasEnvioPanel from "@/components/admin/TarifasEnvioPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tarifas de envío — Llita.3D" };

export default async function TarifasEnvioAdminPage() {
  const tarifas = await listarTarifasEnvio();

  return (
    <div>
      <Link href="/admin/logistica" className="text-sm text-primary hover:underline">
        ← Volver a Logística
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Tarifas de envío por zona</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        El checkout del cliente ofrece estas zonas (y siempre la opción de retiro en taller sin costo).
        Puedes crear una tarifa por región (Ej: Metropolitana) o por comuna específica (Ej: Providencia)
        según lo que necesites cobrar.
      </p>

      <TarifasEnvioPanel tarifasIniciales={tarifas} />
    </div>
  );
}
