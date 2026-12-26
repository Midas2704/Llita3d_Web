import Link from "next/link";
import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import { listarProductosPublico } from "@/lib/catalogo";
import { listarPortafolioPublico, urlImagenPortafolio } from "@/lib/portafolio";
import { listarEventosPublicos } from "@/lib/eventos";
import { obtenerCalificacionesRecientes, obtenerResumenCalificaciones } from "@/lib/calificaciones";
import { obtenerConfiguracionMarca } from "@/lib/marca";
import { obtenerDropActivo } from "@/lib/drops";
import DropSemanal from "@/components/DropSemanal";
import { listarFotosGaleria } from "@/lib/ugc";
import { obtenerConfigFidelizacionPublica, obtenerMiTarjeta } from "@/lib/fidelizacion";
import { obtenerSesionCliente } from "@/lib/session";
import { listarFaqPublico } from "@/lib/faq";
import ProductoFoto from "@/components/ProductoFoto";
import WidgetTarjetaFidelizacion from "@/components/WidgetTarjetaFidelizacion";
import ProductoBadges from "@/components/ProductoBadges";
import RevealGrid from "@/components/RevealGrid";
import Hero from "@/components/Hero";
import Faq from "@/components/Faq";
import GanaRecompensas from "@/components/GanaRecompensas";
import PorQueElegirnos from "@/components/PorQueElegirnos";
import Resenas from "@/components/Resenas";
import GaleriaClientesStrip from "@/components/GaleriaClientesStrip";
import { ArrowRight, Calendar, Sparkles } from "lucide-react";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function Home() {
  const productos = await listarProductosPublico();
  const marcadosDestacados = productos.filter((p) => p.destacado);
  // Sin ninguno marcado desde /admin/catalogo, se muestran los más recientes
  // (la API los devuelve ordenados del más antiguo al más nuevo).
  const destacados = (marcadosDestacados.length > 0 ? marcadosDestacados : [...productos].reverse()).slice(0, 8);
  const hayOfertas = productos.some((p) => (p.descuentoPct ?? 0) > 0);
  const portafolio = await listarPortafolioPublico();
  const recientes = portafolio.slice(0, 6);
  const calificaciones = await obtenerResumenCalificaciones();
  const resenas = await obtenerCalificacionesRecientes();
  const fotosGaleria = await listarFotosGaleria();
  const marca = await obtenerConfiguracionMarca().catch(() => undefined);
  const categorias = await listarCategoriasPublicas();
  const dropActivo = await obtenerDropActivo().catch(() => undefined);
  const eventos = await listarEventosPublicos();
  const proximoEvento = eventos.find((e) => e.tipo === "PROXIMO");
  const preguntasFaq = await listarFaqPublico();

  const sesionCliente = await obtenerSesionCliente();
  const configFidelizacion = sesionCliente ? await obtenerConfigFidelizacionPublica() : undefined;
  const miTarjeta = configFidelizacion?.activa ? await obtenerMiTarjeta() : undefined;

  const nombreNegocio = marca?.nombreNegocio ?? "Llita.3D";
  const jsonLdLocalBusiness = {
    "@context": "https://schema.org",
    "@type": "3DPrintingService",
    name: nombreNegocio,
    description: marca?.slogan ?? "Impresión 3D personalizada en Chile: medallas, trofeos, llaveros, pins y merchandising.",
    url: SITE_URL,
    image: `${SITE_URL}/logo.jpg`,
    telephone: marca?.whatsapp ? `+${marca.whatsapp}` : undefined,
    email: "llita.3d@gmail.com",
    address: { "@type": "PostalAddress", addressCountry: "CL" },
    areaServed: "CL",
    priceRange: "$$",
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdLocalBusiness) }}
      />
      {/* RF-WEB-INI-001/002: presentación de Llita.3D y banner con productos destacados */}
      <Hero
        nombreNegocio={marca?.nombreNegocio}
        slogan={marca?.slogan}
        heroImagen={
          marca?.heroImagenUrl
            ? {
                url: marca.heroImagenUrl,
                alt: marca.heroImagenAlt || marca.nombreNegocio || "Llita.3D",
                urlMobile: marca.heroImagenMobilUrl,
                altMobile: marca.heroImagenMobilAlt,
                ajuste: marca.heroAjuste,
                posicionX: marca.heroPosicionX,
                posicionY: marca.heroPosicionY,
                zoom: marca.heroZoom,
              }
            : {
                // Sin imagen configurada desde /admin/configuracion/marca,
                // se muestra el GIF animado del isotipo por defecto.
                url: "/hero.gif",
                alt: marca?.nombreNegocio || "Llita.3D",
                urlMobile: null,
                altMobile: null,
                ajuste: "cover",
                posicionX: 50,
                posicionY: 50,
                zoom: 100,
              }
        }
      />

      {/* Drop semanal de edición limitada: solo se muestra si Jefa activó
          uno desde /admin/drops (desactivado por defecto). */}
      {dropActivo && <DropSemanal drop={dropActivo} sesionActiva={Boolean(sesionCliente)} />}

      {miTarjeta?.tieneTarjeta && (
        <WidgetTarjetaFidelizacion
          sellosActuales={miTarjeta.sellosActuales}
          sellosParaRecompensa={miTarjeta.sellosParaRecompensa}
        />
      )}

      {proximoEvento && (
        <Link
          href={`/eventos/${proximoEvento.id}`}
          className="block border-b border-border bg-primary/10 transition-colors hover:bg-primary/15"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 text-sm">
            <Calendar size={16} className="shrink-0 text-primary" aria-hidden />
            <span className="font-semibold text-primary">Próximo evento:</span>
            <span>
              {proximoEvento.titulo} —{" "}
              {new Date(`${proximoEvento.fechaInicio}T00:00:00`).toLocaleDateString("es-CL", {
                day: "numeric",
                month: "long",
              })}
              {proximoEvento.lugar ? ` en ${proximoEvento.lugar}` : ""}
            </span>
            <ArrowRight size={14} className="ml-auto shrink-0 text-primary" aria-hidden />
          </div>
        </Link>
      )}

      {hayOfertas && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <Link
            href="/ofertas"
            className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/10 px-6 py-4 transition-colors hover:border-accent/50"
          >
            <span className="flex items-center gap-2 font-semibold text-accent">
              <Sparkles size={16} aria-hidden />
              Tenemos ofertas activas por tiempo limitado
            </span>
            <span className="flex items-center gap-1 text-sm font-semibold text-accent">
              Ver ofertas
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
        </section>
      )}

      {/* RF-WEB-INI-002: productos destacados */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold">Productos destacados</h2>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {destacados.map((p) => (
            <Link
              key={p.slug}
              href={`/producto/${p.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
            >
              <div className="relative">
                <ProductoFoto
                  imagenes={p.imagenes}
                  seed={p.slug}
                  label={p.nombre}
                  className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
                />
                <ProductoBadges esNuevo={p.esNuevo} esPopular={p.esPopular} />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="font-semibold leading-snug group-hover:text-primary">{p.nombre}</p>
                <div className="mt-auto pt-2">
                  {p.descuentoPct ? (
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-muted-foreground line-through">
                        ${(p.precioOriginal ?? 0).toLocaleString("es-CL")}
                      </span>
                      <span className="font-semibold text-primary">
                        Desde ${p.precioDesde.toLocaleString("es-CL")}
                      </span>
                      <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                        -{p.descuentoPct}%
                      </span>
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Desde ${p.precioDesde.toLocaleString("es-CL")}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </RevealGrid>
      </section>

      {/* Explora por categoría */}
      <section className="mx-auto max-w-6xl px-4 py-16">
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
              key={t.id}
              href={`/portafolio/${t.id}`}
              className="group overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
            >
              <img
                src={urlImagenPortafolio(t.imagenUrl)}
                alt={t.titulo}
                loading="lazy"
                decoding="async"
                className="h-40 w-full bg-background object-contain transition-transform duration-500 group-hover:scale-105"
              />
              <div className="p-4">
                <p className="font-semibold group-hover:text-primary">{t.titulo}</p>
              </div>
            </Link>
          ))}
          {recientes.length === 0 && (
            <p className="text-sm text-muted-foreground">Pronto compartiremos trabajos recientes aquí.</p>
          )}
        </RevealGrid>
      </section>

      <PorQueElegirnos />

      <Resenas resenas={resenas} resumen={calificaciones} />

      <GanaRecompensas />

      <GaleriaClientesStrip fotos={fotosGaleria} />

      <Faq preguntas={preguntasFaq} />

      {/* RF-WEB-INI-003: llamado final a cotización */}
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
    </div>
  );
}
