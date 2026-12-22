import { listarDescuentosVolumenAdmin } from "@/lib/descuentosVolumen";
import DescuentosVolumenAdminLista from "./DescuentosVolumenAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Descuentos por volumen — Llita.3D" };

export default async function DescuentosVolumenAdminPage() {
  const tramos = await listarDescuentosVolumenAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Descuentos por volumen</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Tramos de descuento automático según la cantidad total de unidades compradas en la tienda (compra
        directa o carrito). Se aplica el tramo activo más alto que la cantidad alcance.
      </p>

      <DescuentosVolumenAdminLista tramosIniciales={tramos} />
    </div>
  );
}
