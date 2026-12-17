import Link from "next/link";
import { categorias } from "@/data/categorias";
import { listarProductos } from "@/lib/catalogo";
import { trabajosPortafolio } from "@/data/portafolio";
import PlaceholderImage from "@/components/PlaceholderImage";
import RevealGrid from "@/components/RevealGrid";
import Hero from "@/components/Hero";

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
              className="group overflow-hidden rounded-xl border border-neutral-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-sky-600/10 dark:border-neutral-800"
            >
              <PlaceholderImage seed={p.slug} label={p.nombre} className="h-40 w-full transition-transform duration-500 group-hover:scale-105" />
              <div className="p-4">
                <p className="font-semibold group-hover:text-sky-600">{p.nombre}</p>
                <p className="mt-1 text-sm text-neutral-500">
                  Desde ${p.precioDesde.toLocaleString("es-CL")}
                </p>
              </div>
            </Link>
          ))}
        </RevealGrid>
      </section>

      {/* RF-WEB-INI-003: acceso rápido a cotizaciones */}
      <section className="bg-sky-600">
        <div className="mx-auto max-w-6xl px-4 py-12 text-center text-white">
          <h2 className="text-2xl font-bold">¿Tienes un proyecto en mente?</h2>
          <p className="mt-2 text-sky-100">
            Cuéntanos qué necesitas y te enviamos una cotización personalizada, sin costo.
          </p>
          <Link
            href="/cotizar"
            className="mt-6 inline-block rounded-full bg-white px-6 py-3 text-sm font-semibold text-sky-700 transition-transform hover:scale-105 hover:bg-sky-50"
          >
            Cotizar ahora
          </Link>
        </div>
      </section>

      {/* RF-WEB-INI-004: trabajos recientes */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Trabajos recientes</h2>
          <Link href="/portafolio" className="text-sm font-semibold text-sky-600 hover:underline">
            Ver portafolio completo
          </Link>
        </div>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-3">
          {recientes.map((t) => (
            <Link
              key={t.slug}
              href={`/portafolio/${t.slug}`}
              className="group overflow-hidden rounded-xl border border-neutral-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-sky-600/10 dark:border-neutral-800"
            >
              <PlaceholderImage seed={t.slug} label={t.titulo} className="h-40 w-full transition-transform duration-500 group-hover:scale-105" />
              <div className="p-4">
                <p className="font-semibold group-hover:text-sky-600">{t.titulo}</p>
              </div>
            </Link>
          ))}
        </RevealGrid>
      </section>

      {/* RF-WEB-INI-005/006: clientes/marcas y testimonios (contenido de ejemplo) */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold">Lo que dicen nuestros clientes</h2>
        <p className="mt-1 text-sm text-neutral-500">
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
              className="rounded-xl border border-neutral-200 p-6 transition-shadow duration-300 hover:shadow-lg hover:shadow-sky-600/10 dark:border-neutral-800"
            >
              <blockquote className="text-sm text-neutral-700 dark:text-neutral-300">“{t.texto}”</blockquote>
              <figcaption className="mt-3 text-xs font-semibold text-neutral-500">{t.autor}</figcaption>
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
              className="rounded-full border border-neutral-300 px-4 py-2 text-sm transition-colors hover:border-sky-600 hover:text-sky-600 dark:border-neutral-700"
            >
              {c.nombre}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
