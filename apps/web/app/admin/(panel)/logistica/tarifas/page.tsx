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
      <h1 className="mt-4 text-2xl font-bold">Tarifas de envío por región</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        El checkout del cliente ofrece estas regiones (y siempre la opción de retiro en taller sin costo).
      </p>

      <TarifasEnvioPanel tarifasIniciales={tarifas} />
    </div>
  );
}
