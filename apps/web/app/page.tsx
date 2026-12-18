import Link from "next/link";
import { categorias } from "@/data/categorias";
import { listarProductos } from "@/lib/catalogo";
import { trabajosPortafolio } from "@/data/portafolio";
import PlaceholderImage from "@/components/PlaceholderImage";
import RevealGrid from "@/components/RevealGrid";
import Hero from "@/components/Hero";
import { ArrowRight, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Home() {
  const productos = await listarProductos();
  const destacados = productos.slice(0, 4);
  const recientes = trabajosPortafolio.slice(0, 3);

  return (
    <div>
      {/* RF-WEB-INI-001/002: presentación de Llita.3D y banner con productos destacados */}
      <Hero />

      {/* RF-WEB-INI-002: productos destacados */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold">Productos destacados</h2>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {destacados.map((p) => (
            <Link
              key={p.slug}
              href={`/producto/${p.slug}`}
              className="group overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
            >
              <PlaceholderImage seed={p.slug} label={p.nombre} className="h-40 w-full transition-transform duration-500 group-hover:scale-105" />
              <div className="p-4">
                <p className="font-semibold group-hover:text-primary">{p.nombre}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Desde ${p.precioDesde.toLocaleString("es-CL")}
                </p>
              </div>
            </Link>
          ))}
        </RevealGrid>
      </section>

      {/* RF-WEB-INI-003: acceso rápido a cotizaciones */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-surface/40 px-6 py-14 text-center shadow-xl shadow-primary/10 backdrop-blur-xl sm:px-12">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/25 via-transparent to-accent/20"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-primary/30 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-accent/20 blur-3xl"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
              <Sparkles size={14} aria-hidden />
              Cotización sin costo
            </span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              ¿Tienes un proyecto en mente?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Cuéntanos qué necesitas y te enviamos una cotización personalizada, sin costo.
            </p>
            <Link
              href="/cotizar"
              className="group mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-105 hover:bg-primary-hover"
            >
              Cotizar ahora
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* RF-WEB-INI-004: trabajos recientes */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Trabajos recientes</h2>
          <Link href="/portafolio" className="text-sm font-semibold text-primary hover:underline">
            Ver portafolio completo
          </Link>
        </div>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-3">
          {recientes.map((t) => (
            <Link
              key={t.slug}
              href={`/portafolio/${t.slug}`}
              className="group overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
            >
              <PlaceholderImage seed={t.slug} label={t.titulo} className="h-40 w-full transition-transform duration-500 group-hover:scale-105" />
              <div className="p-4">
                <p className="font-semibold group-hover:text-primary">{t.titulo}</p>
              </div>
            </Link>
          ))}
        </RevealGrid>
      </section>

      {/* RF-WEB-INI-005/006: clientes/marcas y testimonios (contenido de ejemplo) */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold">Lo que dicen nuestros clientes</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Testimonios de ejemplo — pendiente reemplazar con reseñas reales autorizadas.
        </p>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-3">
          {[
            {
              texto: "Las medallas llegaron antes de lo esperado y quedaron increíbles.",
              autor: "Organización deportiva (ejemplo)",
            },
            {
              texto: "Excelente atención para personalizar nuestro merchandising corporativo.",
              autor: "Empresa cliente (ejemplo)",
            },
            {
              texto: "Los llaveros NFC fueron un éxito en nuestro evento de lanzamiento.",
              autor: "Startup cliente (ejemplo)",
            },
          ].map((t, i) => (
            <figure
              key={i}
              className="rounded-xl border border-border bg-surface p-6 transition-shadow duration-300 hover:shadow-lg hover:shadow-primary/20"
            >
              <blockquote className="text-sm text-foreground/90">“{t.texto}”</blockquote>
              <figcaption className="mt-3 text-xs font-semibold text-muted-foreground">{t.autor}</figcaption>
            </figure>
          ))}
        </RevealGrid>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="text-2xl font-bold">Explora por categoría</h2>
        <div className="mt-6 flex flex-wrap gap-3">
          {categorias.map((c) => (
            <Link
              key={c.slug}
              href={`/catalogo/${c.slug}`}
              className="rounded-full border border-border px-4 py-2 text-sm transition-colors hover:border-primary hover:text-primary"
            >
              {c.nombre}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
