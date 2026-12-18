import ContactoForm from "./ContactoForm";

export const metadata = {
  title: "Contacto — Llita.3D",
};

export default function ContactoPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Contacto
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Hablemos de tu proyecto</h1>
      <p className="mt-4 text-muted-foreground">
        ¿Tienes una consulta general? Escríbenos. Si ya sabes lo que necesitas fabricar,
        mejor usa el{" "}
        <a href="/cotizar" className="text-primary hover:underline">
          formulario de cotización
        </a>
        .
      </p>

      <div className="mt-8">
        <ContactoForm />
      </div>

      <div className="mt-10 rounded-xl border border-border p-6 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">Otros canales (datos de ejemplo)</p>
        <ul className="mt-2 space-y-1">
          <li>Instagram: @llita.3d</li>
          <li>WhatsApp: +56 9 4875 2240</li>
          <li>Correo: llita.3d@gmail.com</li>
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">
          Pendiente confirmar canales y horarios oficiales de atención.
        </p>
      </div>
    </div>
  );
}
