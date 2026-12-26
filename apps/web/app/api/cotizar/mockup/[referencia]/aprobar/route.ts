import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { aprobarMockupPublico } from "@/lib/submissions";

type Params = { params: { referencia: string } };

export async function POST(_request: Request, { params }: Params) {
  try {
    const mockup = await aprobarMockupPublico(params.referencia);
    return NextResponse.json(mockup);
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
