import { FileText, Truck, CreditCard, Ban, RotateCcw } from "lucide-react";
import { obtenerTerminosCondiciones } from "@/lib/terminos";
import TextoFormateado from "@/components/TextoFormateado";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Términos y condiciones — Llita.3D",
  description: "Condiciones de compra, plazos, pagos, cancelaciones y devoluciones de Llita.3D.",
};

const SECCIONES = [
  { clave: "condicionesGenerales" as const, titulo: "Condiciones generales", icon: FileText },
  { clave: "plazosEntrega" as const, titulo: "Plazos de entrega", icon: Truck },
  { clave: "condicionesPago" as const, titulo: "Condiciones de pago", icon: CreditCard },
  { clave: "cancelaciones" as const, titulo: "Cancelaciones", icon: Ban },
  { clave: "politicaDevoluciones" as const, titulo: "Política de devoluciones", icon: RotateCcw },
];

export default async function TerminosPage() {
  const terminos = await obtenerTerminosCondiciones();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Legal
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Términos y condiciones</h1>
      <p className="mt-4 text-muted-foreground">
        Estas son las condiciones de compra de Llita.3D. Al confirmar un pedido, aceptas estos términos
        vigentes al momento de la compra.
      </p>

      <div className="mt-8 space-y-6">
        {SECCIONES.map(({ clave, titulo, icon: Icon }) => (
          <section key={clave} className="rounded-xl border border-border bg-surface p-5">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Icon size={18} className="text-primary" aria-hidden />
              {titulo}
            </h2>
            <TextoFormateado texto={terminos[clave]} className="mt-2 text-sm text-muted-foreground" />
          </section>
        ))}
      </div>

      <p className="mt-8 text-sm text-muted-foreground">
        ¿Dudas o reclamos? Escríbenos por WhatsApp o a{" "}
        <a href="mailto:llita.3d@gmail.com" className="text-primary hover:underline">
          llita.3d@gmail.com
        </a>
        .
      </p>
    </div>
  );
}
