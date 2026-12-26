import { listarFotosGaleria } from "@/lib/ugc";
import GaleriaGrid from "./GaleriaGrid";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Galería de clientes",
  description: "Fotos reales que nos comparten nuestros clientes mostrando sus piezas de Llita.3D en contexto.",
  alternates: { canonical: "/galeria" },
};

export default async function GaleriaPage() {
  const fotos = await listarFotosGaleria();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Galería de clientes
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Así lucen nuestras piezas en la vida real</h1>
      <p className="mt-4 text-muted-foreground">
        Fotos que nos comparten nuestros propios clientes mostrando sus piezas en contexto. ¿Ya recibiste la
        tuya? Sube tu foto desde tu cuenta.
      </p>

      <GaleriaGrid fotos={fotos} />
    </div>
  );
}
