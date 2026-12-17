import { Suspense } from "react";
import CotizarForm from "./CotizarForm";
import { listarProductos } from "@/lib/catalogo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cotizar — Llita.3D",
};

export default async function CotizarPage() {
  const productos = await listarProductos();
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold">Pide tu cotización</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Cuéntanos qué necesitas. Te confirmaremos la recepción de inmediato y te enviaremos
        la cotización formal a la brevedad.
      </p>

      <div className="mt-8">
        <Suspense fallback={null}>
          <CotizarForm productos={productos} />
        </Suspense>
      </div>
    </div>
  );
}
