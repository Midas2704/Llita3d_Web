import { listarFaqAdmin } from "@/lib/marketing";
import FaqAdminLista from "./FaqAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "FAQ — Llita.3D" };

export default async function FaqAdminPage() {
  const items = await listarFaqAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Preguntas frecuentes</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Preguntas y respuestas que se muestran en la sección FAQ del home. Solo se ven en la web las
        preguntas activas, en el orden de esta lista.
      </p>

      <FaqAdminLista itemsIniciales={items} />
    </div>
  );
}
