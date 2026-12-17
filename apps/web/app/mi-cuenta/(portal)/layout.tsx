import { redirect } from "next/navigation";
import { obtenerSesionCliente } from "@/lib/session";
import PortalNav from "@/components/mi-cuenta/PortalNav";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesionCliente();
  if (!sesion) {
    redirect("/mi-cuenta/login");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="flex flex-col gap-10 md:flex-row">
        <PortalNav nombre={sesion.nombre} />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
