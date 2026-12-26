import { listarMisionesCliente } from "@/lib/misiones";
import MisionesCliente from "@/components/mi-cuenta/MisionesCliente";

export const dynamic = "force-dynamic";
export const metadata = { title: "Misiones y recompensas — Mi cuenta — Llita.3D" };

export default async function MisionesClientePage() {
  const misiones = await listarMisionesCliente();

  return (
    <div>
      <h1 className="text-2xl font-bold">Misiones y recompensas</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Gana descuentos y regalos completando misiones: algunas se cumplen solas con tus pedidos, otras
        reclámalas subiendo evidencia de tu publicación en redes.
      </p>
      <div className="mt-6">
        <MisionesCliente misionesIniciales={misiones} />
      </div>
    </div>
  );
}
