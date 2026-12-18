import { Star } from "lucide-react";
import RevealGrid from "@/components/RevealGrid";

// Testimonios de ejemplo — pendiente reemplazar con reseñas reales autorizadas por los clientes
// (publicar trabajos/opiniones de terceros depende de una regla de negocio aún sin resolver).
const testimonios = [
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
  {
    texto: "Era mi primera vez pidiendo algo personalizado y me explicaron todo el proceso sin apuro.",
    autor: "Cliente particular (ejemplo)",
  },
];

export default function Testimonios() {
  return (
    <section id="testimonios" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-2xl font-bold">Lo que dicen nuestros clientes</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Testimonios de ejemplo — pendiente reemplazar con reseñas reales autorizadas.
      </p>
      <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {testimonios.map((t, i) => (
          <figure
            key={i}
            className="rounded-xl border border-border bg-surface p-6 transition-shadow duration-300 hover:shadow-lg hover:shadow-primary/20"
          >
            <div className="flex gap-0.5 text-primary" aria-hidden>
              {Array.from({ length: 5 }).map((_, star) => (
                <Star key={star} size={14} fill="currentColor" strokeWidth={0} />
              ))}
            </div>
            <blockquote className="mt-3 text-sm text-foreground/90">“{t.texto}”</blockquote>
            <figcaption className="mt-3 text-xs font-semibold text-muted-foreground">{t.autor}</figcaption>
          </figure>
        ))}
      </RevealGrid>
    </section>
  );
}
