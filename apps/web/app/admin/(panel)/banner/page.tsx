import { listarMensajesBannerAdmin } from "@/lib/marketing";
import BannerAdminLista from "./BannerAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Banner promocional — Llita.3D" };

export default async function BannerAdminPage() {
  const mensajes = await listarMensajesBannerAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Banner promocional</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Mensajes de la cinta animada que se muestra en todo el sitio (ej. &quot;Inauguración: 15% de
        descuento&quot;, &quot;Envío gratis sobre $30.000&quot;). Crea los mensajes que quieras y actívalos
        cuando los necesites, sin pedir cambios de código: solo se ven en la web los mensajes activos, en el
        orden de la lista.
      </p>

      <BannerAdminLista mensajesIniciales={mensajes} />
    </div>
  );
}
