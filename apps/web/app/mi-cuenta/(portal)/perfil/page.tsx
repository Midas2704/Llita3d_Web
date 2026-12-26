import { obtenerSesionCliente } from "@/lib/session";
import { buscarClientePorEmail } from "@/lib/clientes";
import PerfilForm from "./PerfilForm";
import ActivarNotificacionesPush from "@/components/mi-cuenta/ActivarNotificacionesPush";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi perfil — Llita.3D" };

export default async function PerfilPage() {
  const sesion = await obtenerSesionCliente();
  const cliente = sesion ? await buscarClientePorEmail(sesion.email) : undefined;

  return (
    <div>
      <h1 className="text-2xl font-bold">Mi perfil</h1>
      <p className="mt-1 text-sm text-muted-foreground">Actualiza tus datos de contacto.</p>
      {cliente && (
        <PerfilForm
          inicial={{
            nombre: cliente.nombre,
            telefono: cliente.telefono,
            direccion: cliente.direccion,
            email: cliente.email,
          }}
        />
      )}
      <ActivarNotificacionesPush vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />
    </div>
  );
}
