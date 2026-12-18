import Link from "next/link";
import { IMPRESORAS, listarColaImpresora } from "@/lib/taller";
import ColaMaquinaPanel from "@/components/admin/ColaMaquinaPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cola por máquina — Llita.3D" };

export default async function ColaTallerAdminPage() {
  const colas = await Promise.all(IMPRESORAS.map((impresora) => listarColaImpresora(impresora)));

  return (
    <div>
      <Link href="/admin/taller" className="text-sm text-primary hover:underline">
        ← Taller
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Cola de impresión por máquina</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Qué imprimir primero en cada impresora, según la fecha de entrega del pedido. Usa las flechas para reordenar
        a mano.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {IMPRESORAS.map((impresora, i) => (
          <ColaMaquinaPanel key={impresora} impresora={impresora} ordenesIniciales={colas[i]} />
        ))}
      </div>
    </div>
  );
}
