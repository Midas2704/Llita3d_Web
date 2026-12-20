export const metadata = {
  title: "Política de privacidad — Llita.3D",
  description: "Cómo Llita.3D recopila, usa y protege los datos de sus clientes.",
};

export default function PoliticaPrivacidadPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Legal
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Política de privacidad</h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Última actualización: diciembre de 2026. Esta política explica qué datos recopila Llita.3D a
        través de este sitio web, para qué los usa y cómo puedes ejercer tus derechos sobre ellos.
      </p>

      <div className="mt-10 space-y-8 text-sm text-muted-foreground">
        <section>
          <h2 className="text-lg font-bold text-foreground">1. Qué datos recopilamos</h2>
          <p className="mt-2">
            Cuando cotizas un proyecto, nos contactas o creas una cuenta en el portal de clientes,
            recopilamos los datos que nos entregas directamente: nombre, correo electrónico, número de
            teléfono (WhatsApp), y los detalles de tu proyecto (archivos, imágenes, descripción). Si
            compras un producto, además registramos la dirección de envío y el estado del pedido y del
            pago.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-foreground">2. Para qué usamos tus datos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Responder cotizaciones y solicitudes de contacto.</li>
            <li>Procesar, producir y despachar tus pedidos.</li>
            <li>Comunicarnos contigo por correo o WhatsApp sobre el estado de tu pedido.</li>
            <li>Mejorar nuestro catálogo y atención, en base a calificaciones y comentarios.</li>
          </ul>
          <p className="mt-2">No vendemos ni compartimos tus datos con terceros con fines publicitarios.</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-foreground">3. Dónde se guardan tus datos</h2>
          <p className="mt-2">
            Tus datos se almacenan en nuestra base de datos, con acceso restringido únicamente al
            personal de Llita.3D que necesita esa información para atender tu pedido (atención al
            cliente, producción, logística y finanzas).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-foreground">4. Cookies</h2>
          <p className="mt-2">
            Usamos cookies técnicas, necesarias para mantener tu sesión iniciada en el portal de
            clientes y el panel de administración. No usamos cookies de rastreo publicitario de
            terceros.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-foreground">5. Tus derechos</h2>
          <p className="mt-2">
            Puedes pedirnos en cualquier momento acceder, corregir o eliminar tus datos personales,
            o saber qué información tenemos sobre ti. Para ejercer estos derechos, escríbenos a{" "}
            <a href="mailto:llita.3d@gmail.com" className="text-primary hover:underline">
              llita.3d@gmail.com
            </a>{" "}
            o contáctanos por WhatsApp desde nuestra página de{" "}
            <a href="/contacto" className="text-primary hover:underline">
              contacto
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-foreground">6. Cambios a esta política</h2>
          <p className="mt-2">
            Podemos actualizar esta política a medida que el sitio y nuestros servicios evolucionen.
            Si hacemos cambios importantes, lo indicaremos en esta misma página.
          </p>
        </section>
      </div>
    </div>
  );
}
