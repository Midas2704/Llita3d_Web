import { obtenerConfiguracionMarca } from "@/lib/marca";
import ConfiguracionMarcaForm from "@/components/admin/ConfiguracionMarcaForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración de marca — Llita.3D" };

export default async function ConfiguracionMarcaAdminPage() {
  const configuracion = await obtenerConfiguracionMarca();

  return (
    <div>
      <h1 className="text-2xl font-bold">Configuración de marca</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Cambia el logo, los colores, el nombre del negocio, el slogan, el WhatsApp y las redes sociales
        que se muestran en todo el sitio, sin tocar código.
      </p>

      <ConfiguracionMarcaForm configInicial={configuracion} />
    </div>
  );
}
