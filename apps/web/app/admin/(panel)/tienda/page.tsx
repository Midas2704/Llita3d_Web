import Link from "next/link";
import { listarProductosTienda } from "@/lib/tienda";
import TiendaAdminLista from "./TiendaAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tienda — Panel admin — Llita.3D" };

export default async function TiendaAdminPage() {
  const productos = await listarProductosTienda();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Tienda</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {productos.length} producto(s) de compra inmediata.
          </p>
        </div>
        <Link
          href="/admin/tienda/nuevo"
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
        >
          + Nuevo producto
        </Link>
      </div>

      <TiendaAdminLista productos={productos} />
    </div>
  );
}
