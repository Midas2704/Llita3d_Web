import { redirect } from "next/navigation";
import { obtenerSesionCliente } from "@/lib/session";
import { buscarClientePorEmail } from "@/lib/clientes";
import { obtenerMiTarjeta } from "@/lib/fidelizacion";
import PortalNav from "@/components/mi-cuenta/PortalNav";
import AvisoVerificacionEmail from "@/components/mi-cuenta/AvisoVerificacionEmail";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    redirect("/mi-cuenta/login");
  }

  const cliente = await buscarClientePorEmail(sesion.email);
  const tarjeta = await obtenerMiTarjeta();
  const recompensasPendientes = tarjeta?.recompensas.filter((r) => !r.canjeada).length ?? 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      {cliente && !cliente.emailVerificado && <AvisoVerificacionEmail />}
      <div className="flex flex-col gap-10 md:flex-row">
        <PortalNav
          nombre={sesion.nombre}
          recompensasPendientes={recompensasPendientes}
          tier={cliente?.tier ? { nombre: cliente.tier.nombre, colorBadge: cliente.tier.colorBadge } : null}
          descuentoEfectivoPct={cliente?.descuentoEfectivoPct}
        />

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
