import Link from "next/link";
import { Suspense } from "react";
import CotizarGrupoForm from "./CotizarGrupoForm";
import { listarProductosPublico } from "@/lib/catalogo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cotización grupal",
  description:
    "Cotiza un pedido grupal o por lote para tu club, colegio o evento: medallas, trofeos y piezas personalizadas con nombres o grabados individuales.",
  alternates: { canonical: "/cotizar-grupo" },
};

export default async function CotizarGrupoPage() {
  const productos = await listarProductosPublico();
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Cotización grupal
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Pedidos para clubes, colegios y eventos</h1>
      <p className="mt-4 text-muted-foreground">
        Si necesitas medallas, trofeos u otras piezas para un campeonato, graduación o evento, cuéntanos
        los detalles acá: cantidad estimada, fecha del evento y la lista de nombres o grabados. Te
        enviaremos una cotización por volumen a la brevedad.
      </p>
      <p className="mt-4 text-sm text-muted-foreground">
        ¿Es un pedido individual?{" "}
        <Link href="/cotizar" className="font-semibold text-primary hover:underline">
          Usa el cotizador normal
        </Link>
        .
      </p>

      <div className="mt-8">
        <Suspense fallback={null}>
          <CotizarGrupoForm productos={productos} />
        </Suspense>
      </div>
    </div>
  );
}
