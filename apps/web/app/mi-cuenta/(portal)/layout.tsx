import { redirect } from "next/navigation";
import { obtenerSesionCliente } from "@/lib/session";
import { buscarClientePorEmail } from "@/lib/clientes";
import PortalNav from "@/components/mi-cuenta/PortalNav";
import AvisoVerificacionEmail from "@/components/mi-cuenta/AvisoVerificacionEmail";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    redirect("/mi-cuenta/login");
  }

  const cliente = await buscarClientePorEmail(sesion.email);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      {cliente && !cliente.emailVerificado && <AvisoVerificacionEmail />}
      <div className="flex flex-col gap-10 md:flex-row">
        <PortalNav
          nombre={sesion.nombre}
          tier={cliente?.tier ? { nombre: cliente.tier.nombre, colorBadge: cliente.tier.colorBadge } : null}
          descuentoEfectivoPct={cliente?.descuentoEfectivoPct}
        />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
