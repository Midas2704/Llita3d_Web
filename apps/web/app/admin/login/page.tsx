import AdminLoginForm from "./LoginForm";

export const metadata = { title: "Panel admin — Llita.3D" };

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Panel admin / moderador</h1>
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Acceso restringido a roles SUPERADMIN y COMERCIAL.
      </p>
      <div className="mt-8">
        <AdminLoginForm />
      </div>
    </div>
  );
}
