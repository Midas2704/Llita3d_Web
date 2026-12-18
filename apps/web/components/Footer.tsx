import Link from "next/link";
import Image from "next/image";
import { AtSign, MessageCircle, Mail } from "lucide-react";

type FooterProps = {
  nombreNegocio?: string;
  urlLogoIcon?: string | null;
  whatsapp?: string;
  redesSociales?: Record<string, string>;
};

function formatearWhatsapp(numero: string): string {
  // "56948752240" -> "+56 9 4875 2240" (formato chileno); si no calza con
  // ese patrón, se muestra el número tal cual.
  const match = numero.match(/^56(\d)(\d{4})(\d{4})$/);
  if (!match) return `+${numero}`;
  return `+56 ${match[1]} ${match[2]} ${match[3]}`;
}

export default function Footer({
  nombreNegocio = "Llita.3D",
  urlLogoIcon = null,
  whatsapp = "56948752240",
  redesSociales = {},
}: FooterProps) {
  const redes = Object.entries(redesSociales).filter(([, url]) => url);

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <p className="flex items-center gap-2 text-base font-bold text-foreground">
              {urlLogoIcon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={urlLogoIcon}
                  alt={nombreNegocio}
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 rounded-md object-cover"
                />
              ) : (
                <Image
                  src="/logo-icon.jpg"
                  alt={nombreNegocio}
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 rounded-md object-cover"
                />
              )}
              {nombreNegocio}
            </p>
            <p className="mt-2">Impresión 3D personalizada: medallas, trofeos, llaveros y más.</p>
            {redes.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-3">
                {redes.map(([red, url]) => (
                  <li key={red}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="capitalize hover:text-primary"
                    >
                      {red}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="font-semibold text-foreground">Navegación</p>
            <ul className="mt-2 space-y-1">
              <li><Link href="/catalogo" className="hover:text-primary">Catálogo</Link></li>
              <li><Link href="/tienda" className="hover:text-primary">Tienda</Link></li>
              <li><Link href="/materiales" className="hover:text-primary">Materiales</Link></li>
              <li><Link href="/tarifas" className="hover:text-primary">Tarifario</Link></li>
              <li><Link href="/portafolio" className="hover:text-primary">Portafolio</Link></li>
              <li><Link href="/impresion-3d" className="hover:text-primary">Impresión 3D</Link></li>
              <li><Link href="/nosotros" className="hover:text-primary">Nosotros</Link></li>
              <li><Link href="/cotizar" className="hover:text-primary">Cotizar</Link></li>
              <li><Link href="/contacto" className="hover:text-primary">Contacto</Link></li>
              <li><Link href="/#faq" className="hover:text-primary">Preguntas frecuentes</Link></li>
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
                WhatsApp: {formatearWhatsapp(whatsapp)}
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
