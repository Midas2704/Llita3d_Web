import Link from "next/link";
import { Clock, FileText, HelpCircle, Palette, Settings, Wallet } from "lucide-react";

export const metadata = { title: "Configuración — Llita.3D" };

const SECCIONES = [
  {
    href: "/admin/configuracion/marca",
    icon: Palette,
    titulo: "Marca",
    descripcion: "Logo, colores, nombre del negocio, slogan, WhatsApp, redes sociales y portada del home.",
  },
  {
    href: "/admin/configuracion/operacion",
    icon: Clock,
    titulo: "Operación",
    descripcion:
      "Horario de atención, zona de cobertura, tiempo de respuesta de cotizaciones, límites de las IA del cotizador y ficha técnica de /impresion-3d.",
  },
  {
    href: "/admin/configuracion/pagos",
    icon: Wallet,
    titulo: "Pagos",
    descripcion: "Descuento por transferencia, adelanto de pedidos personalizados y condiciones de pago.",
  },
  {
    href: "/admin/configuracion/terminos",
    icon: FileText,
    titulo: "Términos y condiciones",
    descripcion: "Condiciones generales, plazos de entrega, cancelaciones y política de devoluciones.",
  },
  {
    href: "/admin/configuracion/faq",
    icon: HelpCircle,
    titulo: "Preguntas frecuentes",
    descripcion: "Preguntas y respuestas de la sección FAQ del home.",
  },
];

export default function ConfiguracionAdminPage() {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Settings className="text-primary" aria-hidden />
        <h1 className="text-2xl font-bold">Configuración</h1>
      </div>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Centro de control: todo lo que se puede cambiar sin tocar código, desde cómo se ve y se presenta el
        sitio hasta sus reglas de operación. Lo que ya tiene su propio panel (catálogo, tarifario, banner,
        portafolio, nosotros, seguridad) se maneja desde ahí.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {SECCIONES.map(({ href, icon: Icon, titulo, descripcion }) => (
          <Link
            key={href}
            href={href}
            className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/40"
          >
            <Icon className="text-primary" size={22} aria-hidden />
            <p className="mt-3 font-semibold">{titulo}</p>
            <p className="mt-1 text-sm text-muted-foreground">{descripcion}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
