"use client";

import { useState } from "react";
import { ZoomIn } from "lucide-react";
import Lightbox from "@/components/Lightbox";

export default function TrabajoFoto({ src, alt }: { src: string; alt: string }) {
  const [ampliada, setAmpliada] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label={`Ampliar foto de ${alt}`}
        onClick={() => setAmpliada(true)}
        className="group relative mt-6 block w-full cursor-pointer"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="max-h-[32rem] w-full rounded-xl bg-background object-contain" />
        <span className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-foreground opacity-0 shadow transition-opacity focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary group-hover:opacity-100">
          <ZoomIn size={16} aria-hidden />
        </span>
      </button>

      {ampliada && <Lightbox src={src} alt={alt} onClose={() => setAmpliada(false)} />}
    </>
  );
}
