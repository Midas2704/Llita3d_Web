import { listarTarifasDinamicasAdmin } from "@/lib/tarifasDinamicas";
import TarifasDinamicasAdminLista from "./TarifasDinamicasAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tarifas dinámicas — Llita.3D" };

export default async function TarifasDinamicasAdminPage() {
  const tarifas = await listarTarifasDinamicasAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Tarifas dinámicas</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Recargos automáticos sobre el precio: por plazo corto (pedidos de último minuto), por carga alta
        de la semana de entrega, o por fecha festiva (Navidad, Fiestas Patrias, etc.). Varias reglas
        activas pueden combinarse en un mismo pedido.
      </p>

      <TarifasDinamicasAdminLista tarifasIniciales={tarifas} />
    </div>
  );
}
