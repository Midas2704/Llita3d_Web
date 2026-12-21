import { listarPortafolioAdmin } from "@/lib/portafolio";
import { listarCategoriasAdmin } from "@/lib/catalogoCategorias";
import PortafolioAdminLista from "./PortafolioAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Portafolio — Llita.3D" };

export default async function PortafolioAdminPage() {
  const [trabajos, categorias] = await Promise.all([
    listarPortafolioAdmin(),
    listarCategoriasAdmin(),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Galería de portafolio</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Sube fotos de trabajos terminados, agrégales descripción y categoría, ordénalos y decide cuáles se
        muestran en la web pública (/portafolio).
      </p>

      <PortafolioAdminLista
        trabajosIniciales={trabajos}
        categoriasCatalogo={categorias.filter((c) => c.activa)}
      />
    </div>
  );
}
