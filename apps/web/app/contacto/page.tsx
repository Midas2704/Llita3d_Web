import ContactoForm from "./ContactoForm";

export const metadata = {
  title: "Contacto — Llita.3D",
};

export default function ContactoPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold">Contacto</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        ¿Tienes una consulta general? Escríbenos. Si ya sabes lo que necesitas fabricar,
        mejor usa el{" "}
        <a href="/cotizar" className="text-sky-600 hover:underline">
          formulario de cotización
        </a>
        .
      </p>

      <div className="mt-8">
        <ContactoForm />
      </div>

      <div className="mt-10 rounded-xl border border-neutral-200 p-6 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
        <p className="font-semibold text-neutral-900 dark:text-neutral-100">Otros canales (datos de ejemplo)</p>
        <ul className="mt-2 space-y-1">
          <li>Instagram: @llita.3d</li>
          <li>WhatsApp: +56 9 0000 0000</li>
          <li>Correo: hola@llita3d.cl</li>
        </ul>
        <p className="mt-2 text-xs text-neutral-400">
          Pendiente confirmar canales y horarios oficiales de atención.
        </p>
      </div>
    </div>
  );
}
