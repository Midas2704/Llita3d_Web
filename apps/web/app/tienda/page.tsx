import Link from "next/link";
import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import { listarProductosTiendaPublico } from "@/lib/tienda";
import { listarFavoritos } from "@/lib/favoritos";
import { obtenerSesionCliente } from "@/lib/session";
import { buscarClientePorEmail } from "@/lib/clientes";
import TiendaGrid from "@/components/tienda/TiendaGrid";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tienda",
  description:
    "Compra inmediata de productos de impresión 3D ya listos en Llita.3D, con precio y stock fijos, sin esperar cotización.",
  alternates: { canonical: "/tienda" },
};

export default async function TiendaPage() {
  const [productos, sesion, categorias, favoritos] = await Promise.all([
    listarProductosTiendaPublico(),
    obtenerSesionCliente(),
    listarCategoriasPublicas(),
    listarFavoritos(),
  ]);
  const favoritosTienda = new Set(favoritos.filter((f) => f.itemTipo === "tienda").map((f) => f.itemId));
  const cliente = sesion ? await buscarClientePorEmail(sesion.email) : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Tienda
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Compra inmediata</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Trabajos ya hechos, listos para comprar al instante: sin cotización, con precio y stock fijos. ¿Buscas
        varios productos juntos a mejor precio?{" "}
        <Link href="/bundles" className="text-primary hover:underline">
          Mira los packs
        </Link>
        .
      </p>

      <TiendaGrid
        productos={productos}
        categorias={categorias}
        sesionActiva={Boolean(sesion)}
        favoritos={favoritosTienda}
        descuentoClubPct={cliente?.descuentoEfectivoPct ?? 0}
      />
    </div>
  );
}
