"use client";

import { useEffect, useState } from "react";
import { urlImagenMarca } from "@/lib/marcaCliente";

export type HeroImagenProps = {
  url: string;
  alt: string;
  urlMobile?: string | null;
  altMobile?: string | null;
  ajuste: "contain" | "cover";
  posicionX: number;
  posicionY: number;
  zoom: number;
};

// Imagen/GIF único de la portada, administrado desde
// /admin/configuracion/marca. Se usa <img> normal (no next/image) a
// propósito: el optimizador de next/image puede recodificar un GIF y
// dejarlo estático, y aquí se exige que conserve su animación.
export default function HeroMedia({ imagen }: { imagen: HeroImagenProps | null }) {
  const [prefiereMovimientoReducido, setPrefiereMovimientoReducido] = useState(false);

  useEffect(() => {
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefiereMovimientoReducido(consulta.matches);
    const escuchar = (evento: MediaQueryListEvent) => setPrefiereMovimientoReducido(evento.matches);
    consulta.addEventListener("change", escuchar);
    return () => consulta.removeEventListener("change", escuchar);
  }, []);

  if (!imagen) return null;

  const esGifAnimado = imagen.url.toLowerCase().endsWith(".gif");
  // No existe una versión estática del GIF para ofrecer como alternativa;
  // ante preferencia de movimiento reducido, se omite en vez de forzar la
  // animación (se mantiene la composición centrada en texto, sin placeholder).
  if (esGifAnimado && prefiereMovimientoReducido) return null;

  const urlDesktop = urlImagenMarca(imagen.url);
  const urlMobile = imagen.urlMobile ? urlImagenMarca(imagen.urlMobile) : null;

  const estilo: React.CSSProperties = {
    objectFit: imagen.ajuste,
    objectPosition: `${imagen.posicionX}% ${imagen.posicionY}%`,
    transform: imagen.zoom !== 100 ? `scale(${imagen.zoom / 100})` : undefined,
  };

  return (
    <picture>
      {urlMobile && <source media="(max-width: 1023px)" srcSet={urlMobile} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urlDesktop}
        alt={imagen.alt}
        loading="eager"
        decoding="async"
        className="aspect-square w-full rounded-2xl"
        style={estilo}
      />
    </picture>
  );
}
