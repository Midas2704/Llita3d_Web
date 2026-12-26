import { notFound } from "next/navigation";
import { obtenerMockupPublico } from "@/lib/submissions";
import MockupAprobar from "./MockupAprobar";

export const dynamic = "force-dynamic";

export const metadata = { title: "Mockup de tu solicitud — Llita.3D" };

type Params = { params: { referencia: string } };

export default async function MockupPublicoPage({ params }: Params) {
  const mockup = await obtenerMockupPublico(params.referencia);
  if (!mockup) notFound();

  return <MockupAprobar mockupInicial={mockup} />;
}
