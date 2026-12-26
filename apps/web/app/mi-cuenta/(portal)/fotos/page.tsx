import { listarMisFotos } from "@/lib/ugc";
import MisFotosLista from "./MisFotosLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis fotos — Llita.3D" };

export default async function MisFotosPage() {
  const fotos = await listarMisFotos();

  return (
    <div>
      <h1 className="text-2xl font-bold">Mis fotos</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Comparte fotos de tus piezas en contexto: cómo las usas, cómo lucen en tu casa o evento. Si Jefa las
        aprueba, aparecen en la galería pública.
      </p>

      <MisFotosLista fotosIniciales={fotos} />
    </div>
  );
}
