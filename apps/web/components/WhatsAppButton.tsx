"use client";

import { MessageCircle } from "lucide-react";

const WHATSAPP_MENSAJE = "Hola, quiero cotizar un proyecto de impresión 3D.";

export default function WhatsAppButton({ numero = "56948752240" }: { numero?: string }) {
  const href = `https://wa.me/${numero}?text=${encodeURIComponent(WHATSAPP_MENSAJE)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chatea con nosotros por WhatsApp"
      className="fixed bottom-4 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 sm:bottom-5 sm:right-5 sm:h-14 sm:w-14"
      style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <MessageCircle size={22} className="sm:hidden" aria-hidden />
      <MessageCircle size={26} className="hidden sm:block" aria-hidden />
    </a>
  );
}
