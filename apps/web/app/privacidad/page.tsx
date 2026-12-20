export const metadata = {
  title: "Política de privacidad",
  description:
    "Cómo Llita.3D recopila, usa y protege los datos personales de sus clientes, conforme a la Ley 19.628 sobre protección de la vida privada.",
  alternates: { canonical: "/privacidad" },
};

export default function PrivacidadPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Legal
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Política de privacidad</h1>
      <p className="mt-4 text-sm text-muted-foreground">Última actualización: diciembre de 2026.</p>

      <div className="mt-8 space-y-8 text-sm leading-relaxed text-muted-foreground">
        <section>
          <p>
            Llita.3D (&quot;nosotros&quot;) respeta tu privacidad y trata tus datos personales conforme a la
            Ley N.° 19.628 sobre Protección de la Vida Privada. Esta política explica qué datos
            recopilamos a través de nuestro sitio web, para qué los usamos y qué derechos tienes
            sobre ellos.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">1. Qué datos recopilamos</h2>
          <p className="mt-2">
            Recopilamos únicamente los datos que nos entregas directamente al usar el sitio:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Nombre y datos de contacto (teléfono, correo electrónico) al cotizar, comprar o escribirnos.</li>
            <li>Dirección de despacho, cuando corresponde a un pedido con envío.</li>
            <li>Correo electrónico y contraseña (cifrada) si creas una cuenta en &quot;Mi cuenta&quot;.</li>
            <li>
              Información de la pieza o proyecto a cotizar (descripción, imágenes de referencia)
              que adjuntas al solicitar una cotización.
            </li>
          </ul>
          <p className="mt-2">
            No recopilamos datos bancarios ni de tarjetas: los pagos actuales se coordinan por
            transferencia bancaria, directamente contigo, y no quedan almacenados en el sitio.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">2. Para qué usamos tus datos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Gestionar cotizaciones, pedidos, pagos y despachos.</li>
            <li>Contactarte por WhatsApp, correo o teléfono para coordinar tu pedido.</li>
            <li>Dar soporte a tu cuenta en &quot;Mi cuenta&quot; y mostrarte el historial de tus pedidos.</li>
            <li>Mejorar nuestro catálogo y servicio a partir de las calificaciones que dejas.</li>
          </ul>
          <p className="mt-2">
            No usamos tus datos para marketing ni te enviamos comunicaciones promocionales sin tu
            consentimiento previo.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">3. Con quién compartimos tus datos</h2>
          <p className="mt-2">
            No vendemos ni cedemos tus datos a terceros. Solo se comparten en estos casos:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Con la empresa de transporte elegida, para coordinar el despacho de tu pedido.</li>
            <li>
              Con la pasarela de pago que llegue a usarse en el futuro (por ejemplo, para pagos con
              tarjeta), únicamente al momento de procesar ese pago.
            </li>
            <li>Cuando una autoridad competente lo exija conforme a la ley.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">4. Cómo protegemos tus datos</h2>
          <p className="mt-2">
            Tu contraseña se almacena cifrada (nunca en texto plano) y el acceso al panel de
            administración está restringido por rol a nuestro equipo. Tomamos resguardos razonables
            para evitar accesos no autorizados a tu información.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">5. Tus derechos</h2>
          <p className="mt-2">
            Puedes solicitarnos en cualquier momento acceder, corregir o eliminar tus datos
            personales, o cerrar tu cuenta. Para ejercer estos derechos, escríbenos por WhatsApp o
            al correo que aparece más abajo; responderemos en un plazo razonable.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">6. Contacto</h2>
          <p className="mt-2">
            Para consultas sobre esta política o sobre tus datos personales, escríbenos a{" "}
            <a href="mailto:llita.3d@gmail.com" className="text-primary hover:underline">
              llita.3d@gmail.com
            </a>{" "}
            o por WhatsApp desde el botón flotante del sitio.
          </p>
        </section>
      </div>
    </div>
  );
}
