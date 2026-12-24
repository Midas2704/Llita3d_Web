import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { calcularRecargoDinamico } from "@/lib/tarifasDinamicas";

// Proxy público hacia POST /tarifas-dinamicas/calcular (ver apps/api): se
// usa desde CotizarForm (componente cliente) para mostrar en tiempo real si
// la fecha/cantidad elegidas implican un recargo por último minuto o carga
// de la semana, sin exponer la URL interna de la API al navegador.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const resultado = await calcularRecargoDinamico({
      tipoPedido: "cotizador",
      fechaEntregaDeseada: body.fechaEntregaDeseada || null,
      cantidadPiezas: Number(body.cantidadPiezas) || 1,
      tipoProducto: body.tipoProducto || null,
    });
    return NextResponse.json(resultado);
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
