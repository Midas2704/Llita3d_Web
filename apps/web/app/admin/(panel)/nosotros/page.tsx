import { obtenerNosotrosAdmin } from "@/lib/nosotros";
import NosotrosAdminPanel from "./NosotrosAdminPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nosotros — Llita.3D" };

export default async function NosotrosAdminPage() {
  const datos = await obtenerNosotrosAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Página Nosotros</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Edita los textos y el equipo que se muestran en la web pública (/nosotros): historia, misión,
        integrantes con foto y descripción.
      </p>

      <NosotrosAdminPanel
        paginaInicial={datos?.pagina ?? { intro: "", mision: "", porQueImpresion3d: "", actualizadoEn: "" }}
        equipoInicial={datos?.equipo ?? []}
      />
    </div>
  );
}
