"use client";

import { useState } from "react";
import PlaceholderImage from "@/components/PlaceholderImage";
import RevealGrid from "@/components/RevealGrid";
import ComprarButton from "@/components/tienda/ComprarButton";
import { ESTADOS_PRODUCTO_TIENDA, ETIQUETAS_ESTADO_TIENDA, type ProductoTienda } from "@/lib/estadosTienda";
import type { Categoria } from "@/data/categorias";

const COLORES_ESTADO: Record<ProductoTienda["estado"], string> = {
  DISPONIBLE: "bg-success/15 text-success",
  AGOTADO: "bg-destructive/15 text-destructive",
  EN_PRODUCCION: "bg-warning/15 text-warning",
  PROXIMAMENTE: "bg-surface-elevated text-foreground/90",
};

export default function TiendaGrid({
  productos,
  categorias,
  sesionActiva,
}: {
  productos: ProductoTienda[];
  categorias: Categoria[];
  sesionActiva: boolean;
}) {
  const [categoria, setCategoria] = useState<string>("todas");
  const [estado, setEstado] = useState<string>("todos");

  const filtrados = productos.filter(
    (p) => (categoria === "todas" || p.categoriaSlug === categoria) && (estado === "todos" || p.estado === estado),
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
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          className="rounded-full border border-border bg-surface px-4 py-2 text-sm outline-none focus:border-primary"
        >
          <option value="todos">Cualquier disponibilidad</option>
          {ESTADOS_PRODUCTO_TIENDA.map((est) => (
            <option key={est} value={est}>
              {ETIQUETAS_ESTADO_TIENDA[est]}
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
          {filtrados.map((p) => (
            <div
              key={p.id}
              className="overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
            >
              {p.imagen ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.imagen} alt={p.nombre} className="h-44 w-full bg-background object-contain" />
              ) : (
                <PlaceholderImage seed={p.id} label={p.nombre} className="h-44 w-full" />
              )}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{p.nombre}</p>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${COLORES_ESTADO[p.estado]}`}>
                    {ETIQUETAS_ESTADO_TIENDA[p.estado]}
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
                <ComprarButton producto={p} sesionActiva={sesionActiva} />
              </div>
            </div>
          ))}
        </RevealGrid>
      )}
    </div>
  );
}
