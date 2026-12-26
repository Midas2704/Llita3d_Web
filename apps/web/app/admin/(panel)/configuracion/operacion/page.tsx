import { obtenerConfiguracionGlobal } from "@/lib/configuracionGlobal";
import ConfiguracionOperacionForm from "@/components/admin/ConfiguracionOperacionForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Operación — Llita.3D" };

export default async function ConfiguracionOperacionAdminPage() {
  const configuracion = await obtenerConfiguracionGlobal();

  return (
    <div>
      <h1 className="text-2xl font-bold">Operación</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Datos de atención al cliente, límites de las funciones de IA del cotizador y la ficha técnica que se
        muestra en <code>/impresion-3d</code>, sin tocar código.
      </p>

      <ConfiguracionOperacionForm configInicial={configuracion} />
    </div>
  );
}
