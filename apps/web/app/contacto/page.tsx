import ContactoForm from "./ContactoForm";

export const metadata = {
  title: "Contacto — Llita.3D",
};

export default function ContactoPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold">Contacto</h1>
      <p className="mt-2 text-muted-foreground">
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
          <li>WhatsApp: +56 9 0000 0000</li>
          <li>Correo: hola@llita3d.cl</li>
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">
          Pendiente confirmar canales y horarios oficiales de atención.
        </p>
      </div>
    </div>
  );
}
