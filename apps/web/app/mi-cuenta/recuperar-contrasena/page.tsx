import RecuperarPasswordForm from "./RecuperarPasswordForm";

export const metadata = { title: "Recuperar contraseña — Mi cuenta — Llita.3D" };

export default function RecuperarPasswordPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Recupera tu contraseña</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ingresa tu correo y te enviaremos un link para crear una nueva contraseña.
      </p>
      <div className="mt-8">
        <RecuperarPasswordForm />
      </div>
    </div>
  );
}
