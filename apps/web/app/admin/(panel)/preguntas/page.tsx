import { listarPreguntasAdmin } from "@/lib/preguntasProducto";
import PreguntasAdminPanel from "@/components/admin/PreguntasAdminPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Preguntas y respuestas — Llita.3D" };

export default async function PreguntasAdminPage() {
  const preguntas = await listarPreguntasAdmin();

  return (
    <div>
      <h1 className="text-2xl font-bold">Preguntas y respuestas</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Preguntas que los clientes dejan en la ficha de cada producto. Al responder, la respuesta queda
        visible para todos en /producto/[slug].
      </p>

      <PreguntasAdminPanel preguntasIniciales={preguntas} />
    </div>
  );
}
