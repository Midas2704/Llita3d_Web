"use client";

import { MessageCircle } from "lucide-react";

// Datos de ejemplo — mismo número placeholder usado en Footer/Contacto, pendiente de confirmar.
const WHATSAPP_NUMERO = "56900000000";
const WHATSAPP_MENSAJE = "Hola, quiero cotizar un proyecto de impresión 3D.";

export default function WhatsAppButton() {
  const href = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(WHATSAPP_MENSAJE)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chatea con nosotros por WhatsApp"
      className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
    >
      <MessageCircle size={26} aria-hidden />
    </a>
  );
}
