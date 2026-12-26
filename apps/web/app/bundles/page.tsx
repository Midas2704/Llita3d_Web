import Link from "next/link";
import { listarBundlesPublico } from "@/lib/bundles";
import { obtenerSesionCliente } from "@/lib/session";
import BundlesGrid from "@/components/bundles/BundlesGrid";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Packs",
  description:
    "Packs y bundles temáticos de Llita.3D: varios productos combinados a un precio especial, más conveniente que comprarlos por separado.",
  alternates: { canonical: "/bundles" },
};

export default async function BundlesPage() {
  const [bundles, sesion] = await Promise.all([listarBundlesPublico(), obtenerSesionCliente()]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Packs
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Packs y bundles</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Combos de productos pensados para ir juntos, a un precio especial más conveniente que comprarlos por
        separado. ¿Buscas algo individual?{" "}
        <Link href="/tienda" className="text-primary hover:underline">
          Mira la tienda
        </Link>
        .
      </p>

      <BundlesGrid bundles={bundles} sesionActiva={Boolean(sesion)} />
    </div>
  );
}
