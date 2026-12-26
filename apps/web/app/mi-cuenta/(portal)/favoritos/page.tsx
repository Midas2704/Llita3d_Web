import Link from "next/link";
import { listarFavoritos } from "@/lib/favoritos";
import FavoritosQuitarButton from "./FavoritosQuitarButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis favoritos — Llita.3D" };

const TITULOS_SECCION: Record<string, string> = {
  producto: "Catálogo",
  tienda: "Tienda",
  portafolio: "Portafolio",
};

const ORDEN_SECCION = ["producto", "tienda", "portafolio"] as const;

export default async function FavoritosPage() {
  const favoritos = await listarFavoritos();

  return (
    <div>
      <h1 className="text-2xl font-bold">Mis favoritos</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Los productos y trabajos que has marcado con el corazón.
      </p>

      {favoritos.length === 0 ? (
        <p className="mt-6 text-muted-foreground">
          Todavía no tienes favoritos. Explora el{" "}
          <Link href="/catalogo" className="text-primary hover:underline">
            catálogo
          </Link>
          , la{" "}
          <Link href="/tienda" className="text-primary hover:underline">
            tienda
          </Link>{" "}
          o el{" "}
          <Link href="/portafolio" className="text-primary hover:underline">
            portafolio
          </Link>{" "}
          y marca lo que te guste.
        </p>
      ) : (
        ORDEN_SECCION.map((tipo) => {
          const items = favoritos.filter((f) => f.itemTipo === tipo);
          if (items.length === 0) return null;
          return (
            <div key={tipo} className="mt-8">
              <h2 className="text-lg font-semibold">{TITULOS_SECCION[tipo]}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => {
                  const href =
                    item.itemTipo === "producto"
                      ? `/producto/${item.slugOrId}`
                      : item.itemTipo === "tienda"
                        ? "/tienda"
                        : `/portafolio/${item.slugOrId}`;
                  const etiquetaAccion = item.itemTipo === "tienda" ? "Comprar" : "Cotizar";
                  return (
                    <div
                      key={`${item.itemTipo}-${item.itemId}`}
                      className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface"
                    >
                      {item.imagenUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imagenUrl}
                          alt={item.nombre}
                          className="h-40 w-full bg-background object-contain"
                        />
                      ) : (
                        <div className="flex h-40 w-full items-center justify-center bg-background text-sm text-muted-foreground">
                          Sin imagen
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-4">
                        <p className="font-semibold leading-snug">{item.nombre}</p>
                        {item.precio != null && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            Desde ${item.precio.toLocaleString("es-CL")}
                          </p>
                        )}
                        {!item.disponible && (
                          <p className="mt-1 text-xs text-destructive">Ya no está disponible</p>
                        )}
                        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                          {item.disponible && item.itemTipo !== "portafolio" ? (
                            <Link
                              href={href}
                              className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
                            >
                              {etiquetaAccion}
                            </Link>
                          ) : (
                            <Link href={href} className="text-sm font-semibold text-primary hover:underline">
                              Ver
                            </Link>
                          )}
                          <FavoritosQuitarButton itemTipo={item.itemTipo} itemId={item.itemId} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
