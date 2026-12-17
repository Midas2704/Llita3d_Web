import Link from "next/link";
import { AtSign, MessageCircle, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <p className="flex items-center gap-2 text-base font-bold text-foreground">
              <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden className="shrink-0">
                <rect x="2" y="2" width="28" height="28" rx="8" fill="hsl(var(--primary))" />
                <path
                  d="M16 7 L24 11.5 V20.5 L16 25 L8 20.5 V11.5 Z"
                  fill="none"
                  stroke="white"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
              Llita.3D
            </p>
            <p className="mt-2">Impresión 3D personalizada: medallas, trofeos, llaveros y más.</p>
          </div>
          <div>
            <p className="font-semibold text-foreground">Navegación</p>
            <ul className="mt-2 space-y-1">
              <li><Link href="/catalogo" className="hover:text-primary">Catálogo</Link></li>
              <li><Link href="/portafolio" className="hover:text-primary">Portafolio</Link></li>
              <li><Link href="/cotizar" className="hover:text-primary">Cotizar</Link></li>
              <li><Link href="/contacto" className="hover:text-primary">Contacto</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground">Contacto</p>
            <ul className="mt-2 space-y-2">
              <li className="flex items-center gap-2">
                <AtSign size={16} className="text-primary" aria-hidden />
                @llita.3d (dato de ejemplo)
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle size={16} className="text-primary" aria-hidden />
                WhatsApp: +56 9 0000 0000 (dato de ejemplo)
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} className="text-primary" aria-hidden />
                hola@llita3d.cl (dato de ejemplo)
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-8 text-xs text-muted-foreground/70">
          © Llita.3D. Datos de contacto de ejemplo, pendientes de confirmar.
        </p>
      </div>
    </footer>
  );
}
