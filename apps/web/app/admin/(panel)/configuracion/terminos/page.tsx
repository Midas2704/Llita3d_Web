import { obtenerTerminosCondiciones } from "@/lib/terminos";
import ConfiguracionTerminosForm from "@/components/admin/ConfiguracionTerminosForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Términos y condiciones — Llita.3D" };

export default async function ConfiguracionTerminosAdminPage() {
  const configuracion = await obtenerTerminosCondiciones();

  return (
    <div>
      <h1 className="text-2xl font-bold">Términos y condiciones</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Edita el texto de cada sección de los términos y condiciones de compra que se muestran en{" "}
        <code>/terminos</code>, sin tocar código.
      </p>

      <ConfiguracionTerminosForm configInicial={configuracion} />
    </div>
  );
}
