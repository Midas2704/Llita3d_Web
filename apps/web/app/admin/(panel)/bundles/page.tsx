import Link from "next/link";
import { listarBundles } from "@/lib/bundles";
import BundlesAdminLista from "./BundlesAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Packs — Panel admin — Llita.3D" };

export default async function BundlesAdminPage() {
  const bundles = await listarBundles();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Packs</h1>
          <p className="mt-1 text-sm text-muted-foreground">{bundles.length} pack(s) publicado(s).</p>
        </div>
        <Link
          href="/admin/bundles/nuevo"
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
        >
          + Nuevo pack
        </Link>
      </div>

      <BundlesAdminLista bundles={bundles} />
    </div>
  );
}
