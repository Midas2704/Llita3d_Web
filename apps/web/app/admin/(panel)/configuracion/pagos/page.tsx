import { obtenerConfiguracionPagos } from "@/lib/configuracionPagos";
import ConfiguracionPagosForm from "@/components/admin/ConfiguracionPagosForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración de pagos — Llita.3D" };

export default async function ConfiguracionPagosAdminPage() {
  const configuracion = await obtenerConfiguracionPagos();

  return (
    <div>
      <h1 className="text-2xl font-bold">Configuración de pagos</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Define el % de descuento por transferencia y las condiciones de pago de pedidos personalizados
        (adelanto y saldo al recibir).
      </p>

      {configuracion ? (
        <ConfiguracionPagosForm configInicial={configuracion} />
      ) : (
        <p className="mt-6 text-sm text-destructive">No pudimos cargar la configuración de pagos.</p>
      )}
    </div>
  );
}
