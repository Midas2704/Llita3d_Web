import { listarEventosAdmin } from "@/lib/eventos";
import EventosAdminPanel from "./EventosAdminPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Eventos — Llita.3D" };

export default async function EventosAdminPage() {
  const eventos = await listarEventosAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Eventos y experiencias</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Crea eventos pasados o próximos, sube la foto de portada y la galería de fotos, agrega un video y
        decide cuáles se muestran en la web pública (/eventos).
      </p>

      <EventosAdminPanel eventosIniciales={eventos} />
    </div>
  );
}
