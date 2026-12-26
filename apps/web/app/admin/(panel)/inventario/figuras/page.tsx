import Link from "next/link";
import { listarStockFiguras } from "@/lib/stockFiguras";
import FigurasAdminLista from "./FigurasAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Stock de figuras — Llita.3D" };

export default async function StockFigurasAdminPage() {
  const figuras = await listarStockFiguras();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/inventario" className="text-sm text-primary hover:underline">
            ← Inventario
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Stock de figuras</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {figuras.length} figura(s) registrada(s). Piezas ya impresas que se mantienen de base (distinto
            del stock de /tienda, para venta, y del inventario de filamento, materia prima).
          </p>
        </div>
      </div>

      <FigurasAdminLista figurasIniciales={figuras} />
    </div>
  );
}
