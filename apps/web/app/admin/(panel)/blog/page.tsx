import { listarArticulosAdmin } from "@/lib/blog";
import BlogAdminLista from "./BlogAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Blog — Llita.3D" };

export default async function BlogAdminPage() {
  const articulos = await listarArticulosAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Blog</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Artículos de /blog (guías sobre materiales, precios, etc). Solo se muestran en la web pública los que
        marques como &quot;Publicado&quot;.
      </p>

      <BlogAdminLista articulosIniciales={articulos} />
    </div>
  );
}
