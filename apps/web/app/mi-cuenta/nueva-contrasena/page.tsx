import { Suspense } from "react";
import NuevaPasswordForm from "./NuevaPasswordForm";

export const metadata = { title: "Nueva contraseña — Mi cuenta — Llita.3D" };

export default function NuevaPasswordPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Crea una nueva contraseña</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Elige una contraseña nueva de al menos 6 caracteres.
      </p>
      <div className="mt-8">
        <Suspense fallback={null}>
          <NuevaPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
