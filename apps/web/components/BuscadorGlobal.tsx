"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Package, ShoppingBag, Image as ImageIcon, FileText } from "lucide-react";
import type { BusquedaGlobal } from "@/lib/busqueda";

const ICONOS_SECCION: Record<string, typeof Package> = {
  catalogo: Package,
  tienda: ShoppingBag,
  portafolio: ImageIcon,
  blog: FileText,
};

const RETRASO_DEBOUNCE_MS = 300;

export default function BuscadorGlobal() {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [termino, setTermino] = useState("");
  const [resultado, setResultado] = useState<BusquedaGlobal | null>(null);
  const [cargando, setCargando] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cerrar() {
    setAbierto(false);
    setTermino("");
    setResultado(null);
  }

  function abrir() {
    setAbierto(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  useEffect(() => {
    if (!abierto) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") cerrar();
    }
    function onClickFuera(e: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        cerrar();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickFuera);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickFuera);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const q = termino.trim();
    if (!q) {
      setResultado(null);
      setCargando(false);
      return;
    }

    setCargando(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const respuesta = await fetch(`/api/buscar?q=${encodeURIComponent(q)}`);
        const datos: BusquedaGlobal = await respuesta.json();
        setResultado(datos);
      } catch {
        setResultado({ query: q, secciones: [], total: 0 });
      } finally {
        setCargando(false);
      }
    }, RETRASO_DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [termino]);

  // El panel admin tiene su propia navegación y no indexa su contenido en
  // /buscar, así que el ícono no se muestra ahí.
  if (pathname?.startsWith("/admin")) return null;

  return (
    <div ref={contenedorRef} className="relative">
      {!abierto ? (
        <button
          type="button"
          aria-label="Buscar en el sitio"
          onClick={abrir}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          <Search size={18} />
        </button>
      ) : (
        <div className="flex h-9 items-center gap-2 rounded-full border border-primary/40 bg-surface px-3">
          <Search size={16} className="shrink-0 text-muted-foreground" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            value={termino}
            onChange={(e) => setTermino(e.target.value)}
            placeholder="Buscar productos, portafolio..."
            className="w-36 bg-transparent text-sm outline-none placeholder:text-muted-foreground sm:w-56"
          />
          <button
            type="button"
            aria-label="Cerrar buscador"
            onClick={cerrar}
            className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <AnimatePresence>
        {abierto && termino.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 max-h-[70vh] w-[22rem] max-w-[90vw] overflow-y-auto rounded-xl border border-border bg-surface-elevated p-2 shadow-lg"
          >
            {cargando && !resultado ? (
              <p className="px-3 py-4 text-sm text-muted-foreground">Buscando...</p>
            ) : resultado && resultado.total > 0 ? (
              <div className="flex flex-col gap-1">
                {resultado.secciones.map((seccion) => {
                  const Icono = ICONOS_SECCION[seccion.seccion] ?? Search;
                  return (
                    <div key={seccion.seccion} className="py-1">
                      <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {seccion.etiqueta}
                      </p>
                      {seccion.items.map((item) => (
                        <Link
                          key={`${seccion.seccion}-${item.id}`}
                          href={item.url}
                          onClick={cerrar}
                          className="flex items-start gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-primary/10 hover:text-primary"
                        >
                          <Icono size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
                          <span>
                            <span className="block font-medium">{item.titulo}</span>
                            {item.descripcion && (
                              <span className="line-clamp-1 block text-xs text-muted-foreground">
                                {item.descripcion}
                              </span>
                            )}
                          </span>
                        </Link>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : (
              resultado && (
                <div className="px-3 py-4 text-sm">
                  <p className="text-muted-foreground">Sin resultados para &quot;{resultado.query}&quot;.</p>
                  <Link
                    href="/cotizar"
                    onClick={cerrar}
                    className="mt-2 inline-block font-semibold text-primary hover:underline"
                  >
                    ¿Buscas algo distinto? Pide tu cotización
                  </Link>
                </div>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
