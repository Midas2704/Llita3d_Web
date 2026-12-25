"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import ProductoFoto from "./ProductoFoto";
import ProductoBadges from "./ProductoBadges";
import { useTilt } from "@/hooks/useTilt";
import { colorBadgeCategoria } from "@/lib/catalogoGrid";

// Card de producto reutilizada en /catalogo, /catalogo/[categoria] y home:
// tilt 3D con brillo especular que sigue al cursor, badge de categoría,
// overlay "Ver detalle" al hover y una variante "grande" para el grid
// heterogéneo (ver lib/catalogoGrid.ts).
export default function ProductoCard({
  slug,
  nombre,
  nombreNodo,
  categoriaSlug,
  categoriaNombre,
  imagenes,
  precioDesde,
  precioOriginal,
  descuentoPct,
  grande = false,
  esNuevo,
  esPopular,
}: {
  slug: string;
  nombre: string;
  nombreNodo?: ReactNode;
  categoriaSlug?: string;
  categoriaNombre?: string;
  imagenes: string[];
  precioDesde: number;
  precioOriginal?: number | null;
  descuentoPct?: number | null;
  grande?: boolean;
  esNuevo?: boolean;
  esPopular?: boolean;
}) {
  const { ref, estilo, manejarMovimiento, manejarSalida } = useTilt<HTMLAnchorElement>();

  return (
    <Link
      ref={ref}
      href={`/producto/${slug}`}
      onMouseMove={manejarMovimiento}
      onMouseLeave={manejarSalida}
      style={{ ...estilo, transformStyle: "preserve-3d" }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-[border-color,box-shadow] duration-300 will-change-transform hover:border-primary/40 hover:shadow-xl hover:shadow-primary/20"
    >
      <div className="relative overflow-hidden">
        <ProductoFoto
          imagenes={imagenes}
          seed={slug}
          label={nombre}
          className={`${grande ? "aspect-[16/10]" : "aspect-[4/3]"} w-full transition-transform duration-500 group-hover:scale-105`}
        />

        {categoriaNombre && categoriaSlug && (
          <span
            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-sm ${colorBadgeCategoria(categoriaSlug)}`}
          >
            {categoriaNombre}
          </span>
        )}

        <ProductoBadges esNuevo={esNuevo} esPopular={esPopular} />

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/45 group-hover:opacity-100">
          <span className="translate-y-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-foreground opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            Ver detalle
          </span>
        </div>

        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(circle at var(--brillo-x, 50%) var(--brillo-y, 50%), rgba(255,255,255,0.18), transparent 55%)",
          }}
        />
      </div>

      <div className={`flex flex-1 flex-col p-4 ${grande ? "sm:p-5" : ""}`}>
        <p className={`font-semibold leading-snug group-hover:text-primary ${grande ? "text-lg" : ""}`}>
          {nombreNodo ?? nombre}
        </p>
        <div className="mt-auto pt-2">
          {descuentoPct ? (
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground line-through">
                ${(precioOriginal ?? 0).toLocaleString("es-CL")}
              </span>
              <span className="font-semibold text-primary">Desde ${precioDesde.toLocaleString("es-CL")}</span>
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                -{descuentoPct}%
              </span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {precioDesde > 0 ? `Desde $${precioDesde.toLocaleString("es-CL")}` : "Cotiza tu proyecto"}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
