import { listarFotosAdmin } from "@/lib/ugc";
import UgcAdminLista from "./UgcAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Galería de clientes — Llita.3D" };

export default async function UgcAdminPage() {
  const fotos = await listarFotosAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Galería de clientes (UGC)</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Fotos que los clientes suben desde su cuenta. Apruébalas para que aparezcan en la galería pública
        (/galeria) y en el home.
      </p>

      <UgcAdminLista fotosIniciales={fotos} />
    </div>
  );
}
