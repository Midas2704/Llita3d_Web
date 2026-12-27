import { z } from "zod";
import { METODOS_PAGO, METODOS_PAGO_HABILITADOS } from "./estados";
import { CATEGORIAS_GASTO } from "./estadosFinanzas";
import { ESTADOS_ENVIO } from "./estadosLogistica";
import { CANALES_CAMPANA, ESTADOS_CAMPANA } from "./estadosMarketing";
import { MATERIALES_IMPRESION } from "./estadosCalculadora";
import { ESTADOS_PRODUCTO_TIENDA } from "./estadosTienda";
import { ESTADOS_BUNDLE } from "./estadosBundles";

// RF-WEB-COT-001..008: formulario de cotización (solicitud SOL, sin prometer precio/plazo).
export const cotizacionSchema = z.object({
  producto: z.string().min(1, "Selecciona un producto o categoría."),
  cantidad: z.coerce
    .number({ message: "Ingresa una cantidad válida." })
    .int("La cantidad debe ser un número entero.")
    .min(1, "La cantidad mínima es 1 unidad."),
  dimensiones: z.string().trim().max(200).optional().or(z.literal("")),
  colores: z.string().trim().min(1, "Indica el o los colores deseados.").max(200),
  fechaRequerida: z.string().trim().optional().or(z.literal("")),
  observaciones: z.string().trim().max(1000).optional().or(z.literal("")),
  nombre: z.string().trim().min(2, "Ingresa tu nombre completo.").max(120),
  email: z.string().trim().email("Ingresa un correo válido."),
  telefono: z.string().trim().min(6, "Ingresa un teléfono de contacto válido.").max(30),
  // Resultado del análisis de imagen con IA (RF-WEB-COT-IA), solo si Jefa
  // configuró OPENAI_API_KEY y el cliente lo generó en el formulario.
  analisisIA: z.string().trim().max(1000).optional().or(z.literal("")),
  // Imagen (data URL base64) generada con el generador de diseño con IA
  // (caminos "crear desde cero" / "ya tengo imagen"), solo si Jefa configuró
  // OPENAI_API_KEY y el cliente generó un diseño antes de enviar.
  imagenIA: z.string().trim().max(3_000_000).optional().or(z.literal("")),
  // Foto de referencia (data URL base64) que el cliente adjunta en el
  // formulario para mostrar qué quiere (diseño, objeto parecido, logo).
  fotoReferencia: z.string().trim().max(7_000_000).optional().or(z.literal("")),
  // Código de referido de otro cliente (opcional, informativo: el staff lo
  // ve en /admin/solicitudes y aplica el descuento manualmente al cotizar,
  // ya que este formulario no calcula precio instantáneo).
  codigoReferido: z.string().trim().max(20).optional().or(z.literal("")),
});

export type CotizacionInput = z.infer<typeof cotizacionSchema>;

// Formulario general de contacto (consultas que no son una solicitud de cotización).
export const contactoSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresa tu nombre completo.").max(120),
  email: z.string().trim().email("Ingresa un correo válido."),
  telefono: z.string().trim().max(30).optional().or(z.literal("")),
  mensaje: z.string().trim().min(10, "Cuéntanos un poco más (mínimo 10 caracteres).").max(2000),
});

export type ContactoInput = z.infer<typeof contactoSchema>;

// Portal cliente (/mi-cuenta): login, registro y edición de perfil.
export const loginClienteSchema = z.object({
  email: z.string().trim().email("Ingresa un correo válido."),
  password: z.string().min(1, "Ingresa tu contraseña."),
});
export type LoginClienteInput = z.infer<typeof loginClienteSchema>;

export const registroClienteSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresa tu nombre completo.").max(120),
  email: z.string().trim().email("Ingresa un correo válido."),
  telefono: z.string().trim().min(6, "Ingresa un teléfono de contacto válido.").max(30),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres.").max(100),
  // Código de referido de otro cliente (opcional, ver programa de referidos).
  codigoReferido: z.string().trim().max(20).optional().or(z.literal("")),
});
export type RegistroClienteInput = z.infer<typeof registroClienteSchema>;

export const recuperarPasswordSchema = z.object({
  email: z.string().trim().email("Ingresa un correo válido."),
});
export type RecuperarPasswordInput = z.infer<typeof recuperarPasswordSchema>;

export const nuevaPasswordSchema = z.object({
  token: z.string().min(1, "Falta el token de recuperación."),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres.").max(100),
});
export type NuevaPasswordInput = z.infer<typeof nuevaPasswordSchema>;

export const perfilClienteSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresa tu nombre completo.").max(120),
  telefono: z.string().trim().min(6, "Ingresa un teléfono de contacto válido.").max(30),
  direccion: z.string().trim().max(200).optional().or(z.literal("")),
});
export type PerfilClienteInput = z.infer<typeof perfilClienteSchema>;

// Panel admin (/admin): login y gestión de catálogo/pedidos.
export const loginStaffSchema = loginClienteSchema;
export type LoginStaffInput = z.infer<typeof loginStaffSchema>;

export const productoSchema = z.object({
  slug: z.string().trim().max(120).optional().or(z.literal("")),
  nombre: z.string().trim().min(2, "Ingresa el nombre del producto.").max(120),
  categoriaSlug: z.string().trim().min(1, "Selecciona una categoría."),
  descripcion: z.string().trim().min(10, "La descripción debe tener al menos 10 caracteres.").max(2000),
  especificaciones: z.array(z.string().trim().min(1)).default([]),
  personalizacion: z.array(z.string().trim().min(1)).default([]),
  colores: z.array(z.string().trim().min(1)).default([]),
  precioDesde: z.coerce.number({ message: "Ingresa un precio válido." }).min(0),
  precioOriginal: z.coerce.number().min(0).nullable().optional(),
  descuentoPct: z.coerce.number().int().min(0).max(100).nullable().optional(),
  descuentoVolumen: z.string().trim().max(300).optional().or(z.literal("")).default(""),
  plazoEstimado: z.string().trim().max(100).optional().or(z.literal("")).default(""),
  pesoBaseGramos: z.coerce.number().int().min(0).nullable().optional(),
  imagenes: z.array(z.string()).default([]),
});
export type ProductoInput = z.infer<typeof productoSchema>;

// Configurador en vivo de /producto/[slug] (color + escala + acabado).
export const precioEstimadoConfiguradorSchema = z.object({
  colorFilamentoId: z.string().trim().min(1, "Selecciona un color."),
  escalaPct: z.coerce.number().int().min(1).max(1000),
  acabado: z.string().trim().min(1, "Selecciona un acabado."),
});
export type PrecioEstimadoConfiguradorInput = z.infer<typeof precioEstimadoConfiguradorSchema>;

// Panel CRM (/admin/clientes, /admin/oportunidades): E03.
export const crearNotaInternaSchema = z.object({
  texto: z.string().trim().min(3, "La nota debe tener al menos 3 caracteres.").max(1000),
});
export type CrearNotaInternaInput = z.infer<typeof crearNotaInternaSchema>;

export const crearOportunidadSchema = z.object({
  titulo: z.string().trim().min(3, "Ingresa un título para la oportunidad.").max(150),
  clienteNombre: z.string().trim().min(2, "Ingresa el nombre del cliente.").max(120),
  clienteEmail: z.string().trim().email("Ingresa un correo válido."),
  clienteTelefono: z.string().trim().min(6, "Ingresa un teléfono de contacto válido.").max(30),
  valorEstimado: z.coerce.number().min(0).optional(),
});
export type CrearOportunidadInput = z.infer<typeof crearOportunidadSchema>;

export const moverEtapaOportunidadSchema = z.object({
  etapa: z.enum(["NUEVO", "CONTACTADO", "COTIZANDO", "GANADA", "PERDIDA"]),
  nota: z.string().trim().max(500).optional().or(z.literal("")),
  valorEstimado: z.coerce.number().min(0).optional(),
});
export type MoverEtapaOportunidadInput = z.infer<typeof moverEtapaOportunidadSchema>;

// Panel Taller/Inventario (/admin/taller, /admin/inventario): E04.
export const crearOrdenTallerSchema = z.object({
  pedidoId: z.string().trim().max(60).optional().or(z.literal("")),
  productoNombre: z.string().trim().min(2, "Ingresa el nombre del producto.").max(150),
  cantidad: z.coerce
    .number({ message: "Ingresa una cantidad válida." })
    .int("La cantidad debe ser un número entero.")
    .min(1, "La cantidad mínima es 1 unidad."),
  fechaEntregaEstimada: z.string().trim().max(10).optional().or(z.literal("")),
  tiempoEstimadoHoras: z.coerce.number().min(0).optional(),
});
export type CrearOrdenTallerInput = z.infer<typeof crearOrdenTallerSchema>;

export const actualizarOrdenTallerSchema = z.object({
  estado: z.enum(["EN_COLA", "IMPRIMIENDO", "TERMINADO", "FALLIDO"]).optional(),
  impresora: z.enum(["Bambu Lab A1 · #1", "Bambu Lab A1 · #2"]).nullable().optional(),
  materialUsado: z.string().trim().max(120).optional().or(z.literal("")),
  gramosUsados: z.coerce.number().min(0).optional(),
  fechaEntregaEstimada: z.string().trim().max(10).optional().or(z.literal("")),
  tiempoEstimadoHoras: z.coerce.number().min(0).optional(),
  nota: z.string().trim().max(500).optional().or(z.literal("")),
});
export type ActualizarOrdenTallerInput = z.infer<typeof actualizarOrdenTallerSchema>;

export const moverOrdenEnColaSchema = z.object({
  id: z.string().trim().min(1),
  impresora: z.enum(["Bambu Lab A1 · #1", "Bambu Lab A1 · #2"]),
  direccion: z.enum(["arriba", "abajo"]),
});
export type MoverOrdenEnColaInput = z.infer<typeof moverOrdenEnColaSchema>;

export const crearItemInventarioSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresa el nombre del filamento.").max(120),
  color: z.string().trim().min(2, "Ingresa el color.").max(60),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Ingresa un color hexadecimal válido (ej: #D4AF37)."),
  marca: z.string().trim().min(2, "Ingresa la marca.").max(60),
  material: z.enum(["PLA", "PETG", "TPU", "ABS", "OTRO"]),
  cantidadGramos: z.coerce.number({ message: "Ingresa una cantidad válida." }).min(0),
  stockMinimoGramos: z.coerce.number({ message: "Ingresa un mínimo válido." }).min(0),
});
export type CrearItemInventarioInput = z.infer<typeof crearItemInventarioSchema>;

export const ajustarStockInventarioSchema = z.object({
  deltaGramos: z.coerce.number({ message: "Ingresa una cantidad válida." }),
});
export type AjustarStockInventarioInput = z.infer<typeof ajustarStockInventarioSchema>;

// Prioridad manual de pedidos (0=normal, 1=urgente, 2=crítico).
export const actualizarPrioridadPedidoSchema = z.object({
  prioridad: z.coerce.number().int().min(0).max(2),
});
export type ActualizarPrioridadPedidoInput = z.infer<typeof actualizarPrioridadPedidoSchema>;

// Stock de figuras/piezas físicas (/admin/inventario/figuras).
export const crearStockFiguraSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresa el nombre de la figura.").max(120),
  descripcion: z.string().trim().max(500).optional().or(z.literal("")),
  categoria: z.string().trim().max(80).optional().or(z.literal("")),
  material: z.string().trim().max(20).optional().or(z.literal("")),
  color: z.string().trim().max(60).optional().or(z.literal("")),
  cantidadDisponible: z.coerce.number().int().min(0).optional(),
  cantidadEnProceso: z.coerce.number().int().min(0).optional(),
  cantidadDanada: z.coerce.number().int().min(0).optional(),
  costoUnitario: z.coerce.number().min(0).optional(),
  notas: z.string().trim().max(1000).optional().or(z.literal("")),
});
export type CrearStockFiguraInput = z.infer<typeof crearStockFiguraSchema>;

export const actualizarStockFiguraSchema = z.object({
  nombre: z.string().trim().min(2).max(120).optional(),
  descripcion: z.string().trim().max(500).optional(),
  categoria: z.string().trim().max(80).optional(),
  material: z.string().trim().max(20).optional(),
  color: z.string().trim().max(60).optional(),
  costoUnitario: z.coerce.number().min(0).nullable().optional(),
  notas: z.string().trim().max(1000).optional(),
  activo: z.boolean().optional(),
});
export type ActualizarStockFiguraInput = z.infer<typeof actualizarStockFiguraSchema>;

export const registrarMovimientoStockFiguraSchema = z.object({
  tipo: z.enum(["ENTRADA", "SALIDA", "AJUSTE", "DANO"]),
  cantidad: z.coerce.number({ message: "Ingresa una cantidad válida." }).int().gt(0),
  motivo: z.string().trim().max(300).optional().or(z.literal("")),
  pedidoId: z.string().trim().optional().or(z.literal("")),
});
export type RegistrarMovimientoStockFiguraInput = z.infer<typeof registrarMovimientoStockFiguraSchema>;

// Panel Calculadora de precio (/admin/calculadora).
export const actualizarConfiguracionCalculadoraSchema = z.object({
  materiales: z
    .array(
      z.object({
        material: z.enum(MATERIALES_IMPRESION),
        precioGramoClp: z.coerce.number({ message: "Ingresa un precio válido." }).min(0),
      }),
    )
    .min(1),
  parametros: z.object({
    costoHoraMaquinaClp: z.coerce.number({ message: "Ingresa un costo válido." }).min(0),
    costoKwhClp: z.coerce.number({ message: "Ingresa un costo válido." }).min(0),
    potenciaMaquinaKw: z.coerce.number({ message: "Ingresa una potencia válida." }).min(0),
    overheadPct: z.coerce.number({ message: "Ingresa un porcentaje válido." }).min(0),
  }),
});
export type ActualizarConfiguracionCalculadoraInput = z.infer<typeof actualizarConfiguracionCalculadoraSchema>;

export const actualizarEstadoPedidoSchema = z.object({
  estado: z.enum([
    "SOLICITADO",
    "EN_COTIZACION",
    "COTIZADO",
    "RECHAZADO",
    "PENDIENTE_PAGO",
    "PAGADO",
    "PAGADO_PARCIALMENTE",
    "PAGADO_COMPLETO",
    "EN_PRODUCCION",
    "LISTO",
    "ENTREGADO",
    "CANCELADO",
  ]),
  nota: z.string().trim().max(500).optional().or(z.literal("")),
  total: z.coerce.number().min(0).optional(),
});
export type ActualizarEstadoPedidoInput = z.infer<typeof actualizarEstadoPedidoSchema>;

// Checkout del cliente (E05): elegir método de pago sobre una cotización aprobada.
export const iniciarPagoSchema = z.object({
  metodo: z.enum(METODOS_PAGO).refine((m) => METODOS_PAGO_HABILITADOS.includes(m), {
    message: "Este método de pago todavía no está disponible.",
  }),
});
export type IniciarPagoInput = z.infer<typeof iniciarPagoSchema>;

// Etiquetas libres (evento/club/campaña) para agrupar pedidos.
export const actualizarEtiquetasPedidoSchema = z.object({
  etiquetas: z.array(z.string().trim().min(1).max(40)).max(20),
});
export type ActualizarEtiquetasPedidoInput = z.infer<typeof actualizarEtiquetasPedidoSchema>;

// Checkout del cliente: elegir región de envío (o retiro en taller) antes de pagar.
export const actualizarEnvioPedidoSchema = z.object({
  regionEnvio: z.string().trim().max(80).nullable().optional(),
});
export type ActualizarEnvioPedidoInput = z.infer<typeof actualizarEnvioPedidoSchema>;

// Calificación del cliente al recibir un pedido (1-5 estrellas + comentario opcional).
export const calificarPedidoSchema = z.object({
  estrellas: z.coerce.number().int().min(1, "Elige al menos 1 estrella.").max(5),
  comentario: z.string().trim().max(500).optional().or(z.literal("")),
});
export type CalificarPedidoInput = z.infer<typeof calificarPedidoSchema>;

// Compra inmediata desde /tienda.
export const comprarTiendaSchema = z.object({
  productoId: z.string().trim().min(1),
  cantidad: z.coerce.number().int().min(1, "La cantidad mínima es 1 unidad."),
});
export type ComprarTiendaInput = z.infer<typeof comprarTiendaSchema>;

// Checkout del carrito (/carrito): varios productos en un solo pedido.
export const comprarCarritoSchema = z.object({
  items: z
    .array(
      z.object({
        productoId: z.string().trim().min(1),
        cantidad: z.coerce.number().int().min(1, "La cantidad mínima es 1 unidad."),
      }),
    )
    .min(1, "El carrito está vacío."),
  // Puntos del programa de fidelización (/mi-cuenta/puntos) a canjear como
  // descuento en esta compra. Ver app.api.v1.puntos en apps/api.
  puntosACanjear: z.coerce.number().int().min(0).optional(),
});
export type ComprarCarritoInput = z.infer<typeof comprarCarritoSchema>;

export const actualizarConfiguracionPuntosSchema = z.object({
  clpPorPunto: z.coerce.number({ message: "Ingresa un valor válido." }).positive(),
  valorPuntoClp: z.coerce.number({ message: "Ingresa un valor válido." }).positive(),
  activo: z.boolean(),
});
export type ActualizarConfiguracionPuntosInput = z.infer<typeof actualizarConfiguracionPuntosSchema>;

// Gestión de productos de /admin/tienda.
export const productoTiendaSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresa el nombre del producto.").max(120),
  descripcion: z.string().trim().min(10, "La descripción debe tener al menos 10 caracteres.").max(2000),
  categoriaSlug: z.string().trim().min(1, "Selecciona una categoría."),
  precio: z.coerce.number({ message: "Ingresa un precio válido." }).min(1, "Ingresa un precio válido."),
  precioOriginal: z.coerce.number().min(0).nullable().optional(),
  descuentoPct: z.coerce.number().int().min(0).max(100).nullable().optional(),
  estado: z.enum(ESTADOS_PRODUCTO_TIENDA),
  stock: z.coerce.number({ message: "Ingresa un stock válido." }).int().min(0),
  imagen: z.string().nullable().default(null),
});
export type ProductoTiendaInput = z.infer<typeof productoTiendaSchema>;

// Edición rápida de stock desde /admin/tienda (igual que el toggle de
// "visible": no exige el resto de productoTiendaSchema).
export const stockTiendaSchema = z.object({
  stock: z.coerce.number({ message: "Ingresa un stock válido." }).int().min(0),
});
export type StockTiendaInput = z.infer<typeof stockTiendaSchema>;

// Compra de un pack desde /tienda o /bundles (mismo patrón que comprarTiendaSchema).
export const comprarBundleSchema = z.object({
  bundleId: z.string().trim().min(1),
  cantidad: z.coerce.number().int().min(1, "La cantidad mínima es 1 unidad."),
});
export type ComprarBundleInput = z.infer<typeof comprarBundleSchema>;

// Gestión de packs de /admin/bundles.
export const bundleItemSchema = z.object({
  productoTipo: z.enum(["catalogo", "tienda"]),
  productoId: z.string().trim().min(1),
  cantidad: z.coerce.number().int().min(1, "La cantidad mínima es 1 unidad."),
});

export const bundleSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresa el nombre del pack.").max(120),
  descripcion: z.string().trim().max(2000).optional().default(""),
  precio: z.coerce.number({ message: "Ingresa un precio válido." }).min(1, "Ingresa un precio válido."),
  estado: z.enum(ESTADOS_BUNDLE),
  stock: z.coerce.number({ message: "Ingresa un stock válido." }).int().min(0),
  imagen: z.string().nullable().default(null),
  items: z.array(bundleItemSchema).min(2, "Un pack debe incluir al menos 2 productos."),
});
export type BundleInput = z.infer<typeof bundleSchema>;

// Edición rápida de stock desde /admin/bundles.
export const stockBundleSchema = z.object({
  stock: z.coerce.number({ message: "Ingresa un stock válido." }).int().min(0),
});
export type StockBundleInput = z.infer<typeof stockBundleSchema>;

// Panel Finanzas (/admin/finanzas): E07.
export const crearGastoSchema = z.object({
  categoria: z.enum(CATEGORIAS_GASTO),
  descripcion: z.string().trim().min(3, "Ingresa una descripción del gasto.").max(200),
  monto: z.coerce.number({ message: "Ingresa un monto válido." }).positive("El monto debe ser mayor a 0."),
  fecha: z.string().trim().min(1, "Ingresa la fecha del gasto."),
});
export type CrearGastoInput = z.infer<typeof crearGastoSchema>;

// Panel Logística (/admin/logistica): E07.
export const actualizarEnvioSchema = z.object({
  transportista: z.string().trim().max(120).optional().or(z.literal("")),
  tracking: z.string().trim().max(120).optional().or(z.literal("")),
  estado: z.enum(ESTADOS_ENVIO).optional(),
  nota: z.string().trim().max(500).optional().or(z.literal("")),
});
export type ActualizarEnvioInput = z.infer<typeof actualizarEnvioSchema>;

// Tarifas de envío por región (/admin/logistica/tarifas).
export const crearTarifaEnvioSchema = z.object({
  region: z.string().trim().min(1, "Ingresa el nombre de la región.").max(80),
  precio: z.coerce.number({ message: "Ingresa un precio válido." }).min(0),
  activa: z.boolean().default(true),
});
export type CrearTarifaEnvioInput = z.infer<typeof crearTarifaEnvioSchema>;

export const actualizarTarifaEnvioSchema = z.object({
  region: z.string().trim().min(1).max(80).optional(),
  precio: z.coerce.number().min(0).optional(),
  activa: z.boolean().optional(),
});
export type ActualizarTarifaEnvioInput = z.infer<typeof actualizarTarifaEnvioSchema>;

// Configuración de pagos (/admin/configuracion/pagos).
export const configuracionPagosSchema = z.object({
  descuentoTransferenciaPct: z.coerce.number().min(0).max(1),
  adelantoPedidoPersonalizadoPct: z.coerce.number().min(0).max(1),
  textoCondicionesPago: z.string().trim().min(1, "Escribe el texto de condiciones de pago.").max(2000),
  pagoAlRecibirHabilitado: z.boolean(),
  cuotasHabilitado: z.boolean(),
  cuotasMontoMinimo: z.coerce.number().min(0),
  cuotasMaximas: z.coerce.number().int().min(2).max(12),
});
export type ConfiguracionPagosInput = z.infer<typeof configuracionPagosSchema>;

// Elegir plan de pago en cuotas (checkout, pedidos grandes).
export const crearPlanCuotasSchema = z.object({
  numeroCuotas: z.coerce.number().int().min(2).max(12),
});
export type CrearPlanCuotasInput = z.infer<typeof crearPlanCuotasSchema>;

// Términos y condiciones (/admin/configuracion/terminos).
export const terminosCondicionesSchema = z.object({
  condicionesGenerales: z.string().trim().min(1, "Este texto no puede quedar vacío.").max(20000).optional(),
  plazosEntrega: z.string().trim().min(1, "Este texto no puede quedar vacío.").max(20000).optional(),
  condicionesPago: z.string().trim().min(1, "Este texto no puede quedar vacío.").max(20000).optional(),
  cancelaciones: z.string().trim().min(1, "Este texto no puede quedar vacío.").max(20000).optional(),
  politicaDevoluciones: z.string().trim().min(1, "Este texto no puede quedar vacío.").max(20000).optional(),
});
export type TerminosCondicionesInput = z.infer<typeof terminosCondicionesSchema>;

// Configuración de marca (/admin/configuracion/marca).
export const configuracionMarcaSchema = z.object({
  nombreNegocio: z.string().trim().min(1, "Ingresa el nombre del negocio.").max(120).optional(),
  slogan: z.string().trim().min(1, "Ingresa un slogan.").max(300).optional(),
  whatsapp: z.string().trim().min(6, "Ingresa un número de WhatsApp válido.").max(20).optional(),
  colorPrimario: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "El color debe ser un hex válido, por ejemplo #2F8AF9.")
    .optional(),
  colorAcento: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "El color debe ser un hex válido, por ejemplo #3EBAF4.")
    .optional(),
  redesSociales: z.record(z.string(), z.string()).optional(),
});
export type ConfiguracionMarcaInput = z.infer<typeof configuracionMarcaSchema>;

// Panel Marketing (/admin/marketing): E08.
export const crearCampanaSchema = z.object({
  nombre: z.string().trim().min(3, "Ingresa un nombre para la campaña.").max(150),
  canal: z.enum(CANALES_CAMPANA),
  fechaInicio: z.string().trim().min(1, "Ingresa la fecha de inicio."),
  fechaFin: z.string().trim().optional().or(z.literal("")),
  notas: z.string().trim().max(500).optional().or(z.literal("")),
});
export type CrearCampanaInput = z.infer<typeof crearCampanaSchema>;

export const actualizarCampanaSchema = z.object({
  estado: z.enum(ESTADOS_CAMPANA).optional(),
  clientesAlcanzados: z.coerce.number().int().min(0).optional(),
  conversiones: z.coerce.number().int().min(0).optional(),
  notas: z.string().trim().max(500).optional().or(z.literal("")),
});
export type ActualizarCampanaInput = z.infer<typeof actualizarCampanaSchema>;

// Panel Banner promocional (/admin/banner): cinta animada del sitio público.
export const crearMensajeBannerSchema = z.object({
  texto: z.string().trim().min(2, "Ingresa el texto del mensaje.").max(200),
  icono: z.string().trim().max(10).optional().or(z.literal("")),
});
export type CrearMensajeBannerInput = z.infer<typeof crearMensajeBannerSchema>;

export const actualizarMensajeBannerSchema = z.object({
  texto: z.string().trim().min(2).max(200).optional(),
  icono: z.string().trim().max(10).optional().or(z.literal("")),
  activo: z.boolean().optional(),
});
export type ActualizarMensajeBannerInput = z.infer<typeof actualizarMensajeBannerSchema>;

// Favoritos del cliente (/mi-cuenta/favoritos): catálogo, tienda o portafolio.
export const agregarFavoritoSchema = z.object({
  itemTipo: z.enum(["producto", "tienda", "portafolio"]),
  itemId: z.string().trim().min(1).max(160),
});
export type AgregarFavoritoInput = z.infer<typeof agregarFavoritoSchema>;

// Panel Drops (/admin/drops): drop semanal de edición limitada, implementado
// completo pero desactivado por defecto (ver apps/api .../drops.py).
export const crearDropSchema = z.object({
  titulo: z.string().trim().min(2, "Ingresa el título del drop.").max(200),
  descripcion: z.string().trim().max(2000).optional().or(z.literal("")),
  fotoUrl: z.string().trim().max(500).nullable().optional(),
  precio: z.coerce.number({ message: "Ingresa un precio válido." }).min(0, "Ingresa un precio válido."),
  unidadesDisponibles: z.coerce
    .number({ message: "Ingresa las unidades disponibles." })
    .int()
    .min(0, "Las unidades no pueden ser negativas."),
  fechaLanzamiento: z.string().trim().min(1, "Ingresa la fecha de lanzamiento."),
  activo: z.boolean().optional(),
  productoTiendaId: z.string().trim().nullable().optional(),
});
export type CrearDropInput = z.infer<typeof crearDropSchema>;

export const actualizarDropSchema = z.object({
  titulo: z.string().trim().min(2).max(200).optional(),
  descripcion: z.string().trim().max(2000).optional().or(z.literal("")),
  fotoUrl: z.string().trim().max(500).nullable().optional(),
  precio: z.coerce.number().min(0).optional(),
  unidadesDisponibles: z.coerce.number().int().min(0).optional(),
  fechaLanzamiento: z.string().trim().min(1).optional(),
  activo: z.boolean().optional(),
  productoTiendaId: z.string().trim().nullable().optional(),
});
export type ActualizarDropInput = z.infer<typeof actualizarDropSchema>;

export const comprarDropSchema = z.object({
  cantidad: z.coerce.number().int().min(1, "La cantidad mínima es 1 unidad.").max(20),
});
export type ComprarDropInput = z.infer<typeof comprarDropSchema>;

// Tarjeta de fidelización (/admin/fidelizacion): config del programa de sellos.
export const TIPOS_RECOMPENSA_FIDELIZACION = [
  "DESCUENTO_10PCT",
  "DESCUENTO_20PCT",
  "ENVIO_GRATIS",
  "MATERIAL_PREMIUM",
  "PERSONALIZADO",
] as const;

export const configFidelizacionSchema = z.object({
  activa: z.boolean(),
  sellosParaRecompensa: z.coerce.number().int().min(1).max(100),
  tipoRecompensa: z.enum(TIPOS_RECOMPENSA_FIDELIZACION),
  descripcionRecompensa: z.string().trim().min(1, "Describe la recompensa.").max(500),
  mostrarProgresoPublico: z.boolean(),
});
export type ConfigFidelizacionInput = z.infer<typeof configFidelizacionSchema>;

export const ajustarSellosFidelizacionSchema = z.object({
  delta: z.coerce.number().int().min(-1000).max(1000),
  nota: z.string().trim().min(1, "Explica el motivo del ajuste.").max(300),
});
export type AjustarSellosFidelizacionInput = z.infer<typeof ajustarSellosFidelizacionSchema>;

export const canjearRecompensaFidelizacionSchema = z.object({
  numeroRecompensa: z.coerce.number().int().min(1),
});
export type CanjearRecompensaFidelizacionInput = z.infer<typeof canjearRecompensaFidelizacionSchema>;

// Q&A de productos (/producto/[slug]): cualquiera pregunta sin login.
export const crearPreguntaProductoSchema = z.object({
  nombrePreguntador: z.string().trim().max(120).optional(),
  pregunta: z.string().trim().min(5, "Cuéntanos un poco más en tu pregunta.").max(1000),
});
export type CrearPreguntaProductoInput = z.infer<typeof crearPreguntaProductoSchema>;

// Admin /admin/preguntas: responder y/u ocultar-mostrar una pregunta.
export const actualizarPreguntaProductoSchema = z.object({
  respuesta: z.string().trim().min(1).max(2000).optional(),
  visible: z.boolean().optional(),
});
export type ActualizarPreguntaProductoInput = z.infer<typeof actualizarPreguntaProductoSchema>;

// Club de clientes / tiers de fidelización (/admin/configuracion/tiers).
export const crearTierSchema = z.object({
  nombre: z.string().trim().min(1, "Ingresa el nombre del tier.").max(40),
  descuentoPorcentaje: z.coerce.number().int().min(0).max(100),
  descripcion: z.string().trim().max(500).optional().or(z.literal("")),
  colorBadge: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Usa un color hexadecimal (#RRGGBB)."),
  activo: z.boolean().default(true),
  orden: z.coerce.number().int().min(0).default(0),
});
export type CrearTierInput = z.infer<typeof crearTierSchema>;

export const actualizarTierSchema = crearTierSchema;
export type ActualizarTierInput = z.infer<typeof actualizarTierSchema>;

export const asignarTierClienteSchema = z.object({
  tierId: z.string().uuid().nullable(),
  descuentoPersonalizadoPct: z.coerce.number().int().min(0).max(100).nullable(),
  nombreOrganizacion: z.string().trim().max(200).optional().or(z.literal("")),
});
export type AsignarTierClienteInput = z.infer<typeof asignarTierClienteSchema>;

// Centro de control (/admin/configuracion): valores operativos y de
// contenido sin panel propio hasta ahora.
const maquinaImpresionSchema = z.object({
  nombre: z.string().trim().min(1, "Ingresa el nombre de la máquina.").max(120),
  descripcion: z.string().trim().min(1, "Ingresa una descripción.").max(500),
});

const caracteristicaImpresionSchema = z.object({
  label: z.string().trim().min(1, "Ingresa una etiqueta.").max(80),
  valor: z.string().trim().min(1, "Ingresa un valor.").max(120),
});

const materialImpresionSchema = z.object({
  nombre: z.string().trim().min(1, "Ingresa el nombre del material.").max(40),
  texto: z.string().trim().min(1, "Ingresa una descripción.").max(400),
});

export const configuracionGlobalSchema = z.object({
  emailContactoPublico: z.string().trim().email("Ingresa un correo válido.").max(200).optional(),
  horarioAtencion: z.string().trim().min(1, "Ingresa el horario de atención.").max(300).optional(),
  zonaCobertura: z.string().trim().min(1, "Ingresa la zona de cobertura.").max(300).optional(),
  tiempoRespuestaCotizacion: z.string().trim().min(1, "Ingresa el tiempo de respuesta.").max(300).optional(),
  limiteIntentosIaCotizador: z.coerce.number().int().min(0).max(50).optional(),
  limiteIntentosIaDiseno: z.coerce.number().int().min(0).max(50).optional(),
  umbralStockBajoDefectoGramos: z.coerce.number().int().min(0).max(100000).optional(),
  impresion3dMaquinas: z.array(maquinaImpresionSchema).max(10).optional(),
  impresion3dCaracteristicas: z.array(caracteristicaImpresionSchema).max(20).optional(),
  impresion3dMateriales: z.array(materialImpresionSchema).max(20).optional(),
  impresion3dNotaAbsAsa: z.string().trim().min(1, "Ingresa el texto de la nota.").max(1000).optional(),
});
export type ConfiguracionGlobalInput = z.infer<typeof configuracionGlobalSchema>;

// FAQ (/admin/configuracion/faq): preguntas frecuentes del home.
export const crearPreguntaFaqSchema = z.object({
  pregunta: z.string().trim().min(2, "Ingresa la pregunta.").max(300),
  respuesta: z.string().trim().min(2, "Ingresa la respuesta.").max(2000),
});
export type CrearPreguntaFaqInput = z.infer<typeof crearPreguntaFaqSchema>;

export const actualizarPreguntaFaqSchema = z.object({
  pregunta: z.string().trim().min(2).max(300).optional(),
  respuesta: z.string().trim().min(2).max(2000).optional(),
  activa: z.boolean().optional(),
});
export type ActualizarPreguntaFaqInput = z.infer<typeof actualizarPreguntaFaqSchema>;
