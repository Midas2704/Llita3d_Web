import { Suspense } from "react";
import VerificarEmailStatus from "./VerificarEmailStatus";

export const metadata = { title: "Verificar correo — Mi cuenta — Llita.3D" };

export default function VerificarEmailPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Verificación de correo</h1>
      <div className="mt-8">
        <Suspense fallback={null}>
          <VerificarEmailStatus />
        </Suspense>
      </div>
    </div>
  );
}
