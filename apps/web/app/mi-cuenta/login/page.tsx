import LoginForm from "./LoginForm";

export const metadata = { title: "Ingresar — Mi cuenta — Llita.3D" };

export default function MiCuentaLoginPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Ingresa a tu cuenta</h1>
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Revisa el estado de tus pedidos y tu historial con Llita.3D.
      </p>
      <div className="mt-8">
        <LoginForm />
      </div>
    </div>
  );
}
