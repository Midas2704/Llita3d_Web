import Link from "next/link";
import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import { listarProductosTiendaPublico } from "@/lib/tienda";
import { listarFavoritos } from "@/lib/favoritos";
import { obtenerSesionCliente } from "@/lib/session";
import { listarTarifasDinamicasVigentes } from "@/lib/tarifasDinamicas";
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
  const [productos, sesion, categorias, favoritos, tarifasVigentes] = await Promise.all([
    listarProductosTiendaPublico(),
    obtenerSesionCliente(),
    listarCategoriasPublicas(),
    listarFavoritos(),
    listarTarifasDinamicasVigentes(),
  ]);
  const favoritosTienda = new Set(favoritos.filter((f) => f.itemTipo === "tienda").map((f) => f.itemId));
  const cliente = sesion ? await buscarClientePorEmail(sesion.email) : undefined;

  // De las tarifas vigentes solo nos interesa el recargo festivo que de
  // verdad aplica a /tienda (hoy, al momento de comprar); el de plazo corto
  // no aplica porque la compra en tienda es inmediata, sin fecha de entrega
  // a elegir (ver app.api.v1.tarifas_dinamicas.calcular_recargo).
  const recargoFestivoTienda = tarifasVigentes.find(
    (t) => t.tipo === "FECHA_FESTIVA" && t.aplicaATienda,
  );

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

      {recargoFestivoTienda && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
          Recargo por {recargoFestivoTienda.nombre.toLowerCase()}: +{recargoFestivoTienda.recargoPct}% sobre
          el precio mostrado.
        </p>
      )}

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
