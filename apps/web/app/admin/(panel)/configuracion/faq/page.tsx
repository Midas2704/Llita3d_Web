import { listarFaqAdmin } from "@/lib/faq";
import FaqAdminLista from "./FaqAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Preguntas frecuentes — Llita.3D" };

export default async function FaqAdminPage() {
  const preguntas = await listarFaqAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Preguntas frecuentes</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Preguntas y respuestas que se muestran en la sección FAQ del home. Solo las preguntas activas se ven
        en la web pública, en el orden de esta lista.
      </p>

      <FaqAdminLista preguntasIniciales={preguntas} />
    </div>
  );
}
