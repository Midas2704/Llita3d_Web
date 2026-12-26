import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PlaceholderImage from "@/components/PlaceholderImage";
import ComprarButton from "@/components/tienda/ComprarButton";
import TiendaRelacionados from "@/components/tienda/TiendaRelacionados";
import { listarProductosTiendaPublico, obtenerProductoTienda } from "@/lib/tienda";
import { disponibilidadTienda, ETIQUETAS_DISPONIBILIDAD } from "@/lib/estadosTienda";
import { elegirRelacionados } from "@/lib/relacionados";
import { obtenerSesionCliente } from "@/lib/session";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const producto = await obtenerProductoTienda(params.id);
  if (!producto || !producto.visible) return { title: "Tienda" };

  return {
    title: producto.nombre,
    description: producto.descripcion || `${producto.nombre}, compra inmediata en Llita.3D.`,
    alternates: { canonical: `/tienda/${producto.id}` },
  };
}

export default async function ProductoTiendaPage({ params }: Params) {
  const producto = await obtenerProductoTienda(params.id);
  if (!producto || !producto.visible) notFound();

  const [productos, sesion] = await Promise.all([listarProductosTiendaPublico(), obtenerSesionCliente()]);
  const relacionados = elegirRelacionados(
    productos,
    producto,
    (p) => p.id,
    (p) => p.categoriaSlug,
  );
  const disp = disponibilidadTienda(producto);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link href="/tienda" className="text-sm text-primary hover:underline">
        ← Volver a la tienda
      </Link>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:gap-10">
        {producto.imagen ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={producto.imagen}
            alt={producto.nombre}
            className="aspect-[4/3] w-full rounded-xl bg-background object-contain"
          />
        ) : (
          <PlaceholderImage seed={producto.id} label={producto.nombre} className="aspect-[4/3] w-full rounded-xl" />
        )}

        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            {ETIQUETAS_DISPONIBILIDAD[disp]}
          </span>
          <h1 className="mt-4 text-3xl font-bold">{producto.nombre}</h1>

          <div className="mt-4 rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 to-surface-elevated p-5">
            {producto.descuentoPct ? (
              <p className="flex flex-wrap items-center gap-3">
                <span className="text-lg text-muted-foreground line-through">
                  ${(producto.precioOriginal ?? 0).toLocaleString("es-CL")}
                </span>
                <span className="text-3xl font-bold text-primary">
                  ${producto.precio.toLocaleString("es-CL")}
                </span>
                <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-white">
                  -{producto.descuentoPct}% dcto
                </span>
              </p>
            ) : (
              <p className="text-3xl font-bold text-primary">${producto.precio.toLocaleString("es-CL")}</p>
            )}
            {disp === "INMEDIATA" && (
              <p className="mt-2 text-sm text-muted-foreground">
                {producto.stock <= 3 ? `Últimas ${producto.stock} unidades` : `${producto.stock} disponibles`}
              </p>
            )}
            <ComprarButton producto={producto} sesionActiva={Boolean(sesion)} />
          </div>

          <p className="mt-6 text-muted-foreground">{producto.descripcion}</p>
        </div>
      </div>

      <TiendaRelacionados productos={relacionados} />
    </div>
  );
}
