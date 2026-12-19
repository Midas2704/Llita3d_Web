"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { urlImagenMarca } from "@/lib/marcaCliente";

const INTERVALO_MS = 5000;

function usePrefiereMovimientoReducido() {
  const [reducido, setReducido] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducido(media.matches);
    const onChange = () => setReducido(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return reducido;
}

// Carrusel de fotos promocionales administrables desde /admin/configuracion/marca.
// Se detiene automáticamente si el usuario prefiere menos movimiento, y
// siempre se puede pausar/reanudar manualmente.
export default function HeroCarrusel({ imagenes }: { imagenes: string[] }) {
  const [indice, setIndice] = useState(0);
  const movimientoReducido = usePrefiereMovimientoReducido();
  const [pausado, setPausado] = useState(movimientoReducido);
  const intervaloRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (pausado || imagenes.length <= 1) return;
    intervaloRef.current = setInterval(() => {
      setIndice((i) => (i + 1) % imagenes.length);
    }, INTERVALO_MS);
    return () => {
      if (intervaloRef.current) clearInterval(intervaloRef.current);
    };
  }, [pausado, imagenes.length]);

  if (imagenes.length === 0) return null;

  function irA(nuevoIndice: number) {
    setIndice((nuevoIndice + imagenes.length) % imagenes.length);
  }

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-border bg-surface-elevated">
      <AnimatePresence mode="wait">
        <motion.img
          key={indice}
          src={urlImagenMarca(imagenes[indice])}
          alt=""
          initial={movimientoReducido ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={movimientoReducido ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="h-full w-full object-cover"
        />
      </AnimatePresence>

      {imagenes.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Foto anterior"
            onClick={() => irA(indice - 1)}
            className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronLeft size={18} aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Foto siguiente"
            onClick={() => irA(indice + 1)}
            className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronRight size={18} aria-hidden />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/40 px-2 py-1.5 backdrop-blur">
            {imagenes.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Ir a la foto ${i + 1}`}
                aria-current={i === indice}
                onClick={() => irA(i)}
                className={`h-1.5 w-1.5 rounded-full transition-all ${
                  i === indice ? "w-4 bg-white" : "bg-white/50"
                }`}
              />
            ))}
            <button
              type="button"
              aria-label={pausado ? "Reanudar carrusel" : "Pausar carrusel"}
              onClick={() => setPausado((v) => !v)}
              className="ml-1 inline-flex h-5 w-5 items-center justify-center text-white"
            >
              {pausado ? <Play size={12} aria-hidden /> : <Pause size={12} aria-hidden />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
