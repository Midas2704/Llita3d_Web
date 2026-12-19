import Link from "next/link";
import Image from "next/image";
import { ArrowRight, AtSign, MessageCircle, Mail, Share2 } from "lucide-react";

type FooterProps = {
  nombreNegocio?: string;
  slogan?: string;
  urlLogoIcon?: string | null;
  whatsapp?: string;
  redesSociales?: Record<string, string>;
};

const SERVICIOS = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/tienda", label: "Tienda" },
  { href: "/cotizar", label: "Cotizar" },
  { href: "/tarifas", label: "Tarifario" },
  { href: "/materiales", label: "Materiales" },
];

const EMPRESA = [
  { href: "/portafolio", label: "Portafolio" },
  { href: "/impresion-3d", label: "Impresión 3D" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/contacto", label: "Contacto" },
  { href: "/#faq", label: "Preguntas frecuentes" },
];

function formatearWhatsapp(numero: string): string {
  // "56948752240" -> "+56 9 4875 2240" (formato chileno); si no calza con
  // ese patrón, se muestra el número tal cual.
  const match = numero.match(/^56(\d)(\d{4})(\d{4})$/);
  if (!match) return `+${numero}`;
  return `+56 ${match[1]} ${match[2]} ${match[3]}`;
}

export default function Footer({
  nombreNegocio = "Llita.3D",
  slogan = "Impresión 3D personalizada: medallas, trofeos, llaveros y más.",
  urlLogoIcon = null,
  whatsapp = "56948752240",
  redesSociales = {},
}: FooterProps) {
  const redes = Object.entries(redesSociales).filter(([, url]) => url);

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link
          href="/cotizar"
          className="group flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 via-surface-elevated to-accent/10 px-6 py-5 transition hover:border-primary/40 sm:flex-row sm:items-center"
        >
          <p className="text-base font-semibold text-foreground sm:text-lg">
            ¿Lista para tu próximo proyecto? Cotiza aquí.
          </p>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition group-hover:gap-3">
            Cotizar ahora
            <ArrowRight size={16} aria-hidden />
          </span>
        </Link>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-10 text-sm text-muted-foreground">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-2 text-lg font-bold text-foreground">
              {urlLogoIcon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={urlLogoIcon}
                  alt={nombreNegocio}
                  width={32}
                  height={32}
                  className="h-8 w-8 shrink-0 rounded-md object-cover"
                />
              ) : (
                <Image
                  src="/logo-icon.jpg"
                  alt={nombreNegocio}
                  width={32}
                  height={32}
                  className="h-8 w-8 shrink-0 rounded-md object-cover"
                />
              )}
              {nombreNegocio}
            </p>
            <p className="mt-3 max-w-xs">{slogan}</p>
            {redes.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-3">
                {redes.map(([red, url]) => (
                  <li key={red}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 capitalize transition hover:border-primary hover:text-primary"
                    >
                      <Share2 size={14} aria-hidden />
                      {red}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="font-semibold text-foreground">Servicios</p>
            <ul className="mt-3 space-y-2">
              {SERVICIOS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-primary">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground">Empresa</p>
            <ul className="mt-3 space-y-2">
              {EMPRESA.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-primary">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground">Contacto</p>
            <ul className="mt-3 space-y-2">
              <li className="flex items-center gap-2">
                <AtSign size={16} className="text-primary" aria-hidden />
                @llita.3d
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle size={16} className="text-primary" aria-hidden />
                WhatsApp: {formatearWhatsapp(whatsapp)}
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} className="text-primary" aria-hidden />
                llita.3d@gmail.com
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-8 text-xs text-muted-foreground/70">© Llita.3D.</p>
      </div>
    </footer>
  );
}
