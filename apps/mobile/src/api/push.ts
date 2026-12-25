import { apiRequest } from "./client";

export async function registrarPushToken(token: string, plataforma: string): Promise<void> {
  await apiRequest<void>("/push/registrar", { method: "POST", body: { token, plataforma } });
}
