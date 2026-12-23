import Link from "next/link";
import CotizarRapidoForm from "./CotizarRapidoForm";

export const metadata = {
  title: "Cotización express",
  description:
    "Cotiza en 30 segundos: sube una foto, cuéntanos qué necesitas y déjanos tu teléfono. Te escribimos por WhatsApp.",
  alternates: { canonical: "/cotizar-rapido" },
};

export default function CotizarRapidoPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Cotización express
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Cotiza en 30 segundos</h1>
      <p className="mt-4 text-muted-foreground">
        Sube una foto de lo que necesitas, cuéntanos brevemente de qué se trata y déjanos tu
        teléfono. Te escribimos por WhatsApp con la cotización. Si prefieres el formulario
        completo (con más detalles, fecha de entrega, etc.),{" "}
        <Link href="/cotizar" className="font-semibold text-primary hover:underline">
          ve aquí
        </Link>
        .
      </p>

      <div className="mt-8">
        <CotizarRapidoForm />
      </div>
    </div>
  );
}
