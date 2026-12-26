"use client";

import { useState } from "react";
import Link from "next/link";
import { ZoomIn } from "lucide-react";
import Lightbox from "@/components/Lightbox";
import PlaceholderImage from "@/components/PlaceholderImage";
import ProductoBadges from "@/components/ProductoBadges";
import RevealGrid from "@/components/RevealGrid";
import ComprarButton from "@/components/tienda/ComprarButton";
import FavoritoButton from "@/components/FavoritoButton";
import {
  DISPONIBILIDADES,
  ETIQUETAS_DISPONIBILIDAD,
  disponibilidadTienda,
  type ProductoTienda,
} from "@/lib/estadosTienda";
import type { CategoriaCatalogo as Categoria } from "@/lib/catalogoCategoriasTypes";

const COLORES_DISPONIBILIDAD: Record<ReturnType<typeof disponibilidadTienda>, string> = {
  INMEDIATA: "bg-success/15 text-success",
  ENCARGO: "bg-primary/15 text-primary",
  SIN_STOCK: "bg-destructive/15 text-destructive",
};

export default function TiendaGrid({
  productos,
  categorias,
  sesionActiva,
  favoritos,
  descuentoClubPct = 0,
}: {
  productos: ProductoTienda[];
  categorias: Categoria[];
  sesionActiva: boolean;
  favoritos: Set<string>;
  descuentoClubPct?: number;
}) {
  const [categoria, setCategoria] = useState<string>("todas");
  const [disponibilidad, setDisponibilidad] = useState<string>("todas");
  const [fotoAmpliada, setFotoAmpliada] = useState<{ src: string; alt: string } | null>(null);

  const filtrados = productos.filter(
    (p) =>
      (categoria === "todas" || p.categoriaSlug === categoria) &&
      (disponibilidad === "todas" || disponibilidadTienda(p) === disponibilidad),
  );

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          className="rounded-full border border-border bg-surface px-4 py-2 text-sm outline-none focus:border-primary"
        >
          <option value="todas">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.nombre}
            </option>
          ))}
        </select>
        <select
          value={disponibilidad}
          onChange={(e) => setDisponibilidad(e.target.value)}
          className="rounded-full border border-border bg-surface px-4 py-2 text-sm outline-none focus:border-primary"
        >
          <option value="todas">Cualquier disponibilidad</option>
          {DISPONIBILIDADES.map((d) => (
            <option key={d} value={d}>
              {ETIQUETAS_DISPONIBILIDAD[d]}
            </option>
          ))}
        </select>
      </div>

      {filtrados.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          {productos.length === 0
            ? "Todavía no hay productos publicados en la tienda."
            : "No hay productos que calcen con ese filtro."}
        </p>
      ) : (
        <RevealGrid className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtrados.map((p) => {
            const disp = disponibilidadTienda(p);
            return (
              <div
                key={p.id}
                className="overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
              >
                <Link href={`/tienda/${p.id}`} className="relative block">
                  {p.imagen ? (
                    <button
                      type="button"
                      aria-label={`Ampliar foto de ${p.nombre}`}
                      onClick={() => setFotoAmpliada({ src: p.imagen as string, alt: p.nombre })}
                      className="group/foto relative block h-44 w-full cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.imagen} alt={p.nombre} className="h-44 w-full bg-background object-contain" />
                      <span className="absolute bottom-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 text-foreground opacity-0 shadow transition-opacity group-hover/foto:opacity-100">
                        <ZoomIn size={16} aria-hidden />
                      </span>
                    </button>
                  ) : (
                    <PlaceholderImage seed={p.id} label={p.nombre} className="h-44 w-full" />
                  )}
                  <FavoritoButton
                    itemTipo="tienda"
                    itemId={p.id}
                    inicial={favoritos.has(p.id)}
                    autenticado={sesionActiva}
                    className="absolute right-2 top-2 rounded-full bg-background/80 p-2 text-primary shadow-sm backdrop-blur transition-transform hover:scale-110"
                  />
                  <ProductoBadges
                    esNuevo={p.esNuevo}
                    esPopular={p.esPopular}
                    stockBajo={p.stockBajo}
                    agotado={p.estado === "AGOTADO" || p.stock === 0}
                  />
                </Link>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/tienda/${p.id}`} className="font-semibold hover:text-primary">
                      {p.nombre}
                    </Link>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${COLORES_DISPONIBILIDAD[disp]}`}
                    >
                      {ETIQUETAS_DISPONIBILIDAD[disp]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{p.descripcion}</p>
                  {p.descuentoPct ? (
                    <p className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-sm text-muted-foreground line-through">
                        ${(p.precioOriginal ?? 0).toLocaleString("es-CL")}
                      </span>
                      <span className="font-semibold text-primary">${p.precio.toLocaleString("es-CL")}</span>
                      <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                        -{p.descuentoPct}% dcto
                      </span>
                    </p>
                  ) : (
                    <p className="mt-2 font-semibold text-primary">${p.precio.toLocaleString("es-CL")}</p>
                  )}
                  {descuentoClubPct > 0 && (
                    <p className="mt-1 text-xs font-semibold text-success">
                      Con tu descuento de club: $
                      {Math.round(p.precio * (1 - descuentoClubPct / 100)).toLocaleString("es-CL")} (-
                      {descuentoClubPct}%)
                    </p>
                  )}
                  {disp === "INMEDIATA" && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.stock <= 3 ? `Últimas ${p.stock} unidades` : `${p.stock} disponibles`}
                    </p>
                  )}
                  <ComprarButton producto={p} sesionActiva={sesionActiva} />
                </div>
              </div>
            );
          })}
        </RevealGrid>
      )}

      {fotoAmpliada && (
        <Lightbox src={fotoAmpliada.src} alt={fotoAmpliada.alt} onClose={() => setFotoAmpliada(null)} />
      )}
    </div>
  );
}
