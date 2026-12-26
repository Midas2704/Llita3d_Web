import { listarDropsAdmin } from "@/lib/drops";
import DropsAdminLista from "./DropsAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Drop semanal — Panel admin — Llita.3D" };

export default async function DropsAdminPage() {
  const drops = await listarDropsAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Drop semanal</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Figuras de edición limitada con fecha de lanzamiento y stock contado. Puedes dejar un drop
        configurado y desactivado mientras lo preparas: la sección solo aparece en el sitio público
        cuando activas un drop aquí. Solo puede haber un drop activo a la vez.
      </p>

      <DropsAdminLista dropsIniciales={drops} />
    </div>
  );
}
