import { listarPostsRrss } from "@/lib/postsRrss";
import CalendarioRRSSAdmin from "./CalendarioRRSSAdmin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendario de redes sociales — Llita.3D" };

export default async function CalendarioRRSSPage() {
  const posts = await listarPostsRrss();

  return (
    <div>
      <h1 className="text-2xl font-bold">Calendario de redes sociales</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Planifica qué publicar y cuándo en Instagram, Facebook o TikTok. No publica automáticamente
        (Meta y TikTok requieren apps verificadas): cuando toque publicar, usa &quot;Enviar
        recordatorio&quot; para recibir el texto y la foto por correo, listos para copiar.
      </p>

      <CalendarioRRSSAdmin postsIniciales={posts} />
    </div>
  );
}
