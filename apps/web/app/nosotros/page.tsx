import Link from "next/link";
import { ArrowRight, Calendar, Camera, Heart, Images, Sparkles, Target, Users } from "lucide-react";
import RevealGrid from "@/components/RevealGrid";
import { obtenerNosotrosPublico, urlFotoMiembro } from "@/lib/nosotros";
import { obtenerConfiguracionMarca } from "@/lib/marca";
import { listarEventosPublicos, urlImagenEvento } from "@/lib/eventos";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Sobre nosotros",
  description:
    "Conoce la historia, misión y valores de Llita.3D, taller de impresión 3D personalizada en Chile.",
  alternates: { canonical: "/nosotros" },
};

const valores = [
  {
    icon: Target,
    titulo: "Precisión",
    texto: "Cada pieza pasa por un control de calidad antes de salir del taller, cuidando medidas, acabado y detalle.",
  },
  {
    icon: Sparkles,
    titulo: "Personalización",
    texto: "No hacemos catálogos genéricos: adaptamos diseño, color y material a lo que cada cliente necesita.",
  },
  {
    icon: Heart,
    titulo: "Cercanía",
    texto: "Atendemos como taller chico: respuesta rápida, trato directo y seguimiento real de cada pedido.",
  },
  {
    icon: Users,
    titulo: "Comunidad",
    texto: "Trabajamos con clubes deportivos, empresas y emprendedores que confían en nosotros para sus proyectos.",
  },
];

export default async function NosotrosPage() {
  const [{ pagina, equipo }, marca, eventos] = await Promise.all([
    obtenerNosotrosPublico(),
    obtenerConfiguracionMarca().catch(() => null),
    listarEventosPublicos(),
  ]);
  const instagramUrl = marca?.redesSociales?.instagram;
  const eventosPasadosRecientes = eventos.filter((e) => e.tipo === "PASADO").slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Sobre nosotros
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">La historia detrás de Llita.3D</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">{pagina.intro}</p>

      <section className="mt-12 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">Nuestra misión</h2>
          <p className="mt-3 text-sm text-muted-foreground">{pagina.mision}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">¿Por qué impresión 3D?</h2>
          <p className="mt-3 text-sm text-muted-foreground">{pagina.porQueImpresion3d}</p>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold">Lo que nos mueve</h2>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {valores.map(({ icon: Icon, titulo, texto }) => (
            <div
              key={titulo}
              className="rounded-xl border border-border bg-surface p-6 transition-shadow duration-300 hover:shadow-lg hover:shadow-primary/20"
            >
              <Icon size={22} className="text-primary" aria-hidden />
              <p className="mt-3 font-semibold">{titulo}</p>
              <p className="mt-2 text-sm text-muted-foreground">{texto}</p>
            </div>
          ))}
        </RevealGrid>
      </section>

      {eventosPasadosRecientes.length > 0 && (
        <section className="mt-16">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold">Dónde hemos estado</h2>
            <Link
              href="/eventos"
              className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Ver todos los eventos
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
          <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {eventosPasadosRecientes.map((evento) => (
              <Link
                key={evento.id}
                href={`/eventos/${evento.id}`}
                className="group overflow-hidden rounded-xl border border-border bg-surface transition-shadow hover:border-primary/40 hover:shadow-lg"
              >
                {evento.fotoPortadaUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={urlImagenEvento(evento.fotoPortadaUrl)}
                    alt={evento.titulo}
                    className="h-40 w-full bg-background object-contain"
                  />
                ) : (
                  <div className="flex h-40 w-full items-center justify-center bg-primary/5 text-primary">
                    <Calendar size={28} aria-hidden />
                  </div>
                )}
                <div className="p-4">
                  <p className="font-semibold group-hover:text-primary">{evento.titulo}</p>
                  {evento.lugar && <p className="mt-1 text-xs text-muted-foreground">{evento.lugar}</p>}
                </div>
              </Link>
            ))}
          </RevealGrid>
        </section>
      )}

      {instagramUrl && (
        <section className="mt-16 rounded-2xl border border-primary/25 bg-surface/40 p-6 text-center backdrop-blur-xl sm:p-10">
          <Camera size={28} className="mx-auto text-primary" aria-hidden />
          <h2 className="mt-3 text-xl font-bold">Síguenos en Instagram</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Mira nuestros últimos trabajos y novedades directo desde Instagram.
          </p>
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Seguirnos en Instagram
          </a>
        </section>
      )}

      {equipo.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold">El equipo</h2>
          <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {equipo.map((miembro) => (
              <div
                key={miembro.id}
                className="overflow-hidden rounded-xl border border-border bg-surface"
              >
                {miembro.fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={urlFotoMiembro(miembro.fotoUrl)}
                    alt={miembro.nombre}
                    className="h-48 w-full bg-background object-contain"
                  />
                ) : (
                  <div className="flex h-48 w-full items-center justify-center bg-primary/5 text-primary">
                    <Users size={32} aria-hidden />
                  </div>
                )}
                <div className="p-5">
                  <p className="font-semibold">{miembro.nombre}</p>
                  {miembro.cargo && (
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {miembro.cargo}
                    </p>
                  )}
                  {miembro.descripcion && (
                    <p className="mt-2 text-sm text-muted-foreground">{miembro.descripcion}</p>
                  )}
                </div>
              </div>
            ))}
          </RevealGrid>
        </section>
      )}

      <section className="mt-16 rounded-2xl border border-primary/25 bg-primary/5 p-8 text-center">
        <Images size={28} className="mx-auto text-primary" aria-hidden />
        <h2 className="mt-3 text-xl font-bold">Conoce cómo lucen nuestras piezas en la vida real</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
          Nuestros propios clientes comparten fotos de sus piezas en contexto en nuestra galería.
        </p>
        <Link
          href="/galeria"
          className="group mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover"
        >
          Ver galería de clientes
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </section>
    </div>
  );
}
