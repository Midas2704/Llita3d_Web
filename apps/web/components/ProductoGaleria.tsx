"use client";

import { useState } from "react";
import { X, ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { esFotoReal } from "./ProductoFoto";
import PlaceholderImage from "./PlaceholderImage";

const UMBRAL_SWIPE_PX = 40;

// Galería de fotografías de la ficha de producto.
// - Si hay al menos una fotografía real, esa es la imagen principal (nunca
//   el recuadro de color), aunque el administrador haya dejado ids de
//   placeholder antes en el arreglo `imagenes`.
// - El placeholder solo aparece cuando ningún elemento es una foto real.
// - Si solo hay una foto real, no se muestra fila de miniaturas redundante.
export default function ProductoGaleria({
  imagenes,
  seed,
  nombre,
}: {
  imagenes: string[];
  seed: string;
  nombre: string;
}) {
  const fotos = imagenes.filter(esFotoReal);
  const [indice, setIndice] = useState(0);
  const [lightboxAbierto, setLightboxAbierto] = useState(false);
  const [touchInicioX, setTouchInicioX] = useState<number | null>(null);

  const hayFotos = fotos.length > 0;
  const indiceActual = Math.min(indice, Math.max(fotos.length - 1, 0));

  function irASiguiente() {
    setIndice((i) => (i + 1) % fotos.length);
  }

  function irAAnterior() {
    setIndice((i) => (i - 1 + fotos.length) % fotos.length);
  }

  function onTouchStart(e: React.TouchEvent) {
    setTouchInicioX(e.touches[0]?.clientX ?? null);
  }

  function onTouchEnd(e: React.TouchEvent) {
    if (touchInicioX === null) return;
    const deltaX = (e.changedTouches[0]?.clientX ?? touchInicioX) - touchInicioX;
    if (Math.abs(deltaX) > UMBRAL_SWIPE_PX && fotos.length > 1) {
      if (deltaX < 0) irASiguiente();
      else irAAnterior();
    }
    setTouchInicioX(null);
  }

  return (
    <div>
      <div
        className="group relative aspect-square w-full overflow-hidden rounded-xl bg-surface"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {hayFotos ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fotos[indiceActual]}
              alt={nombre}
              className="h-full w-full object-contain"
            />
            <button
              type="button"
              aria-label="Ampliar imagen"
              onClick={() => setLightboxAbierto(true)}
              className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-foreground opacity-0 shadow transition-opacity focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary group-hover:opacity-100"
            >
              <Expand size={16} aria-hidden />
            </button>
            {fotos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Foto anterior"
                  onClick={irAAnterior}
                  className="absolute left-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface/80 text-foreground shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <ChevronLeft size={18} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="Foto siguiente"
                  onClick={irASiguiente}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface/80 text-foreground shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <ChevronRight size={18} aria-hidden />
                </button>
              </>
            )}
          </>
        ) : (
          <PlaceholderImage seed={seed} label={nombre} className="h-full w-full" />
        )}
      </div>

      {fotos.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {fotos.map((foto, i) => (
            <button
              key={foto.slice(0, 64) + i}
              type="button"
              aria-label={`Ver fotografía ${i + 1} de ${nombre}`}
              aria-current={i === indiceActual}
              onClick={() => setIndice(i)}
              className={`aspect-square overflow-hidden rounded-lg border bg-surface transition ${
                i === indiceActual ? "border-primary ring-2 ring-primary/40" : "border-border hover:border-primary/50"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}

      {lightboxAbierto && hayFotos && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ampliada de ${nombre}`}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxAbierto(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => setLightboxAbierto(false)}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={20} aria-hidden />
          </button>
          {fotos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={(e) => {
                  e.stopPropagation();
                  irAAnterior();
                }}
                className="absolute left-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronLeft size={20} aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Foto siguiente"
                onClick={(e) => {
                  e.stopPropagation();
                  irASiguiente();
                }}
                className="absolute right-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronRight size={20} aria-hidden />
              </button>
            </>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={fotos[indiceActual]}
            alt={nombre}
            className="max-h-full max-w-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
