"use client";

import { Link2, MessageCircle, Send } from "lucide-react";

export default function BotonesCompartir({ url, texto }: { url: string; texto: string }) {
  const urlCodificada = encodeURIComponent(url);
  const textoCodificado = encodeURIComponent(texto);

  const enlaces = [
    {
      nombre: "Facebook",
      icon: Link2,
      href: `https://www.facebook.com/sharer/sharer.php?u=${urlCodificada}`,
    },
    {
      nombre: "X (Twitter)",
      icon: Send,
      href: `https://twitter.com/intent/tweet?url=${urlCodificada}&text=${textoCodificado}`,
    },
    {
      nombre: "WhatsApp",
      icon: MessageCircle,
      href: `https://wa.me/?text=${textoCodificado}%20${urlCodificada}`,
    },
  ];

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Compartir:</span>
      {enlaces.map(({ nombre, icon: Icon, href }) => (
        <a
          key={nombre}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Compartir en ${nombre}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          <Icon size={16} aria-hidden />
        </a>
      ))}
    </div>
  );
}
