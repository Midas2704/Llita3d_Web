import ContactoForm from "./ContactoForm";
import { obtenerConfiguracionMarca } from "@/lib/marca";
import { obtenerConfiguracionGlobal } from "@/lib/configuracionGlobal";

export const metadata = {
  title: "Contacto",
  description: "Contáctanos por WhatsApp, Instagram o correo para consultas sobre impresión 3D con Llita.3D.",
  alternates: { canonical: "/contacto" },
};

export default async function ContactoPage() {
  const marca = await obtenerConfiguracionMarca().catch(() => undefined);
  const config = await obtenerConfiguracionGlobal();
  const redes = Object.entries(marca?.redesSociales ?? {}).filter(([, url]) => url);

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
        <p className="font-semibold text-foreground">Otros canales</p>
        <ul className="mt-2 space-y-1">
          {redes.map(([nombre, url]) => (
            <li key={nombre} className="capitalize">
              {nombre}:{" "}
              <a href={url} target="_blank" rel="noreferrer" className="hover:text-primary hover:underline">
                {url}
              </a>
            </li>
          ))}
          {marca?.whatsapp && <li>WhatsApp: +{marca.whatsapp}</li>}
          <li>Correo: {config.emailContactoPublico}</li>
        </ul>
        <p className="mt-4 font-semibold text-foreground">Horario de atención</p>
        <p className="mt-1">{config.horarioAtencion}</p>
        <p className="mt-4 font-semibold text-foreground">Zona de cobertura</p>
        <p className="mt-1">{config.zonaCobertura}</p>
      </div>
    </div>
  );
}
