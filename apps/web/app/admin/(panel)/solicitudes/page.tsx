import { Inbox, Phone, Users } from "lucide-react";
import { listarSubmissions } from "@/lib/submissions";
import EmptyState from "@/components/EmptyState";

export const dynamic = "force-dynamic";
export const metadata = { title: "Solicitudes — Llita.3D" };

function formatearFecha(iso: string) {
  return new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
}

function formatearFechaEvento(fecha: string) {
  return new Intl.DateTimeFormat("es-CL", { dateStyle: "long" }).format(new Date(`${fecha}T00:00:00`));
}

// Alerta visual si el evento es en menos de 7 días (incluye fechas ya pasadas).
function diasHastaEvento(fecha: string): number {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const evento = new Date(`${fecha}T00:00:00`);
  return Math.ceil((evento.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
}

export default async function SolicitudesAdminPage() {
  const submissions = await listarSubmissions();
  const ordenadas = [...submissions].sort(
    (a, b) => new Date(b.recibidoEn).getTime() - new Date(a.recibidoEn).getTime(),
  );

  return (
    <div>
      <h1 className="text-2xl font-bold">Solicitudes</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Cotizaciones (SOL) y mensajes de contacto (CTC) recibidos desde la web. Mientras no haya pasarela de
        pago, escribe por WhatsApp al teléfono de cada solicitud con la cotización y los datos de
        transferencia.
      </p>

      {ordenadas.length === 0 && (
        <EmptyState
          icon={Inbox}
          title="Todavía no hay solicitudes"
          description="Las cotizaciones y mensajes de contacto que lleguen desde la web aparecerán aquí."
          className="mt-6"
        />
      )}

      <div className="mt-6 flex flex-col gap-4">
        {ordenadas.map((s) => {
          const telefono = typeof s.telefono === "string" ? s.telefono : "";
          const analisisIA = typeof s.analisisIA === "string" ? s.analisisIA : "";
          const imagenIA = typeof s.imagenIA === "string" ? s.imagenIA : "";
          const esGrupal = s.tipoSolicitud === "COTIZACION_GRUPAL";
          const nombreEvento = typeof s.nombreEvento === "string" ? s.nombreEvento : "";
          const clubNombre = typeof s.clubNombre === "string" ? s.clubNombre : "";
          const fechaEvento = typeof s.fechaEvento === "string" ? s.fechaEvento : "";
          const cantidadEstimada = typeof s.cantidadEstimada !== "undefined" ? String(s.cantidadEstimada) : "";
          const personalizaciones = typeof s.personalizaciones === "string" ? s.personalizaciones : "";
          const archivoNombre =
            typeof s.archivoPersonalizacionesNombre === "string" ? s.archivoPersonalizacionesNombre : "";
          const notas = typeof s.notas === "string" ? s.notas : "";
          const eventoUrgente = esGrupal && fechaEvento ? diasHastaEvento(fechaEvento) < 7 : false;
          return (
            <div key={s.referencia} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {esGrupal ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">
                      <Users size={12} aria-hidden />
                      Cotización grupal
                    </span>
                  ) : (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                      {s.tipo === "SOLICITUD_COTIZACION" ? "Cotización" : "Contacto"}
                    </span>
                  )}
                  <span className="font-mono text-sm font-semibold">{s.referencia}</span>
                  {eventoUrgente && (
                    <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-semibold text-destructive">
                      Evento en menos de 7 días
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{formatearFecha(s.recibidoEn)}</span>
              </div>

              {esGrupal && (
                <dl className="mt-3 grid gap-2 rounded-lg bg-accent/5 p-3 text-sm sm:grid-cols-2">
                  {nombreEvento && (
                    <div>
                      <dt className="text-xs text-muted-foreground">Evento</dt>
                      <dd>{nombreEvento}</dd>
                    </div>
                  )}
                  {clubNombre && (
                    <div>
                      <dt className="text-xs text-muted-foreground">Club/organización</dt>
                      <dd>{clubNombre}</dd>
                    </div>
                  )}
                  {fechaEvento && (
                    <div>
                      <dt className="text-xs text-muted-foreground">Fecha del evento</dt>
                      <dd className={eventoUrgente ? "font-semibold text-destructive" : ""}>
                        {formatearFechaEvento(fechaEvento)}
                      </dd>
                    </div>
                  )}
                  {cantidadEstimada && (
                    <div>
                      <dt className="text-xs text-muted-foreground">Cantidad estimada</dt>
                      <dd>{cantidadEstimada}</dd>
                    </div>
                  )}
                  {personalizaciones && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">Lista de grabados/personalizaciones</dt>
                      <dd className="whitespace-pre-line">{personalizaciones}</dd>
                    </div>
                  )}
                  {archivoNombre && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">Archivo adjunto</dt>
                      <dd>{archivoNombre}</dd>
                    </div>
                  )}
                  {notas && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">Notas adicionales</dt>
                      <dd>{notas}</dd>
                    </div>
                  )}
                </dl>
              )}

              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {typeof s.nombre === "string" && s.nombre && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Nombre</dt>
                    <dd>{s.nombre}</dd>
                  </div>
                )}
                {typeof s.email === "string" && s.email && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Correo</dt>
                    <dd>{s.email}</dd>
                  </div>
                )}
                {telefono && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Teléfono</dt>
                    <dd className="flex items-center gap-1 font-semibold text-primary">
                      <Phone size={14} aria-hidden />
                      {telefono}
                    </dd>
                  </div>
                )}
                {typeof s.producto === "string" && s.producto && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Producto</dt>
                    <dd>{s.producto}</dd>
                  </div>
                )}
                {typeof s.cantidad !== "undefined" && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Cantidad</dt>
                    <dd>{String(s.cantidad)}</dd>
                  </div>
                )}
                {typeof s.colores === "string" && s.colores && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Colores</dt>
                    <dd>{s.colores}</dd>
                  </div>
                )}
                {typeof s.dimensiones === "string" && s.dimensiones && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Dimensiones</dt>
                    <dd>{s.dimensiones}</dd>
                  </div>
                )}
                {typeof s.fechaRequerida === "string" && s.fechaRequerida && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Fecha requerida</dt>
                    <dd>{s.fechaRequerida}</dd>
                  </div>
                )}
                {typeof s.mensaje === "string" && s.mensaje && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">Mensaje</dt>
                    <dd>{s.mensaje}</dd>
                  </div>
                )}
                {typeof s.observaciones === "string" && s.observaciones && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">Observaciones</dt>
                    <dd>{s.observaciones}</dd>
                  </div>
                )}
              </dl>

              {analisisIA && (
                <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
                  <p className="text-xs font-semibold text-primary">Análisis de IA (sugerencia, no definitivo)</p>
                  <p className="mt-1 text-foreground/90">{analisisIA}</p>
                </div>
              )}

              {imagenIA && (
                <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
                  <p className="text-xs font-semibold text-primary">
                    Diseño generado con IA (referencia, el cliente ya adelantó parte del trabajo)
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagenIA}
                    alt="Diseño generado con IA"
                    className="mt-2 max-h-64 rounded-lg border border-border"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
