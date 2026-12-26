"use client";

import { useState } from "react";
import { ZoomIn } from "lucide-react";
import ProductoFoto, { esFotoReal } from "./ProductoFoto";
import Lightbox from "./Lightbox";

// Igual que ProductoFoto, pero agrega un botón de lupa que abre la foto en
// un Lightbox, sin interferir con el Link que envuelve la tarjeta del
// producto (stopPropagation + preventDefault).
export default function ProductoFotoZoom({
  imagenes,
  seed,
  label,
  className = "",
}: {
  imagenes: string[];
  seed: string;
  label?: string;
  className?: string;
}) {
  const [ampliada, setAmpliada] = useState(false);
  const foto = imagenes.find(esFotoReal);

  return (
    <div className="relative">
      <ProductoFoto imagenes={imagenes} seed={seed} label={label} className={className} />
      {foto && (
        <button
          type="button"
          aria-label={`Ampliar foto de ${label ?? "producto"}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setAmpliada(true);
          }}
          className="absolute bottom-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 text-foreground opacity-0 shadow transition-opacity focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary group-hover:opacity-100"
        >
          <ZoomIn size={16} aria-hidden />
        </button>
      )}
      {ampliada && foto && (
        <Lightbox
          src={foto}
          alt={label ?? ""}
          onClose={() => setAmpliada(false)}
        />
      )}
    </div>
  );
}
