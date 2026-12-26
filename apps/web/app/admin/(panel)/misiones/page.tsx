import { listarMisionesAdmin, listarMisionesPendientes } from "@/lib/misiones";
import MisionesPanel from "@/components/admin/MisionesPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Misiones y recompensas — Llita.3D" };

export default async function MisionesAdminPage() {
  const [misiones, pendientes] = await Promise.all([listarMisionesAdmin(), listarMisionesPendientes()]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Misiones y recompensas</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Crea misiones automáticas (se completan solas al cumplirse la condición) o de redes sociales (el
        cliente reclama subiendo evidencia y tú la apruebas).
      </p>
      <div className="mt-6">
        <MisionesPanel misionesIniciales={misiones} pendientesIniciales={pendientes} />
      </div>
    </div>
  );
}
