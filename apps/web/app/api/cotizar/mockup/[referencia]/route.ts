import { NextResponse } from "next/server";
import { obtenerMockupPublico } from "@/lib/submissions";

type Params = { params: { referencia: string } };

export async function GET(_request: Request, { params }: Params) {
  const mockup = await obtenerMockupPublico(params.referencia);
  if (!mockup) {
    return NextResponse.json({ error: "No encontramos un mockup para esa referencia." }, { status: 404 });
  }
  return NextResponse.json(mockup);
}
