import { listarTiersAdmin } from "@/lib/clientes";
import TiersAdminLista from "@/components/admin/TiersAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tiers de clientes — Llita.3D" };

export default async function TiersAdminPage() {
  const tiers = await listarTiersAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Club de clientes: tiers</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Niveles de cliente recurrente/club (Normal, Club, VIP) con su % de descuento, aplicado
        automáticamente en la tienda y el cotizador. Asigna el tier a cada cliente desde su ficha en{" "}
        <span className="font-medium">Clientes</span>.
      </p>

      <TiersAdminLista tiersIniciales={tiers} />
    </div>
  );
}
