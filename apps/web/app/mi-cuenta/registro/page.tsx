import RegistroForm from "./RegistroForm";

export const metadata = { title: "Crear cuenta — Llita.3D" };

export default function RegistroPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Crea tu cuenta</h1>
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Para seguir tus pedidos y cotizaciones con Llita.3D.
      </p>
      <div className="mt-8">
        <RegistroForm />
      </div>
    </div>
  );
}
