import { z } from "zod";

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
