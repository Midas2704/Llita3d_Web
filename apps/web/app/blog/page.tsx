import Link from "next/link";
import { listarArticulosPublicos } from "@/lib/blog";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Blog",
  description: "Guías sobre impresión 3D: materiales, precios y cómo cotizar con Llita.3D.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const articulos = await listarArticulosPublicos();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">Blog</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Guías de impresión 3D</h1>
      <p className="mt-3 text-muted-foreground">
        Consejos prácticos sobre materiales, precios y cómo preparar tu proyecto para cotizar.
      </p>

      {articulos.length === 0 ? (
        <p className="mt-10 text-muted-foreground">Todavía no hay artículos publicados.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {articulos.map((a) => (
            <Link
              key={a.id}
              href={`/blog/${a.slug}`}
              className="flex flex-col rounded-xl border border-border bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
            >
              <h2 className="font-semibold">{a.titulo}</h2>
              {a.resumen && <p className="mt-2 text-sm text-muted-foreground">{a.resumen}</p>}
              <span className="mt-4 text-xs font-semibold text-primary">Leer más →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
