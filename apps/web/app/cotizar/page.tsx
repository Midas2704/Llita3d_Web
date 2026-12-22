import Link from "next/link";
import { Suspense } from "react";
import CotizarForm from "./CotizarForm";
import { listarProductosPublico } from "@/lib/catalogo";
import { obtenerCondicionesPagoPublicas } from "@/lib/condicionesPago";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cotizar",
  description:
    "Pide tu cotización de impresión 3D sin costo con Llita.3D: medallas, trofeos, llaveros, pins y proyectos personalizados.",
  alternates: { canonical: "/cotizar" },
};

export default async function CotizarPage() {
  const [productos, condiciones] = await Promise.all([
    listarProductosPublico(),
    obtenerCondicionesPagoPublicas(),
  ]);
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Cotizar
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Pide tu cotización</h1>
      <p className="mt-4 text-muted-foreground">
        Cuéntanos qué necesitas. Te confirmaremos la recepción de inmediato y te enviaremos
        la cotización formal a la brevedad.
      </p>

      <p className="mt-4 text-sm text-muted-foreground">
        ¿Pedido para un club, colegio o evento?{" "}
        <Link href="/cotizar-grupo" className="font-semibold text-primary hover:underline">
          Usa el cotizador grupal
        </Link>
        .
      </p>

      {condiciones && (
        <p className="mt-4 rounded-lg bg-surface-elevated p-3 text-sm text-foreground/90">
          {condiciones.textoCondicionesPago}{" "}
          <Link href="/condiciones-de-pago" className="font-semibold text-primary hover:underline">
            Ver más
          </Link>
        </p>
      )}

      <div className="mt-8">
        <Suspense fallback={null}>
          <CotizarForm productos={productos} />
        </Suspense>
      </div>
    </div>
  );
}
