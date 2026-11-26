import z from "zod";

export const distributorSchema = z.object({
  title: z.string().trim().min(1, "El nombre completo es obligatorio").max(100, "Máximo 100 caracteres"),
  documentNumber: z
    .string()
    .trim()
    .min(1, "El número de documento es obligatorio")
    .max(20, "Máximo 20 caracteres")
    .regex(/^\d+$/, "Solo se permiten números"),
  documentTypeId: z
    .string()
    .min(1, "El tipo de documento es requerido")
    .refine(
      (v) => ["CC", "CE", "TI", "PASSPORT", "NIT"].includes(v),
      "Seleccione un tipo de documento válido"
    ),
  phoneNumber: z
    .string()
    .trim()
    .min(1, "El teléfono es obligatorio")
    .max(20, "Máximo 20 caracteres")
    .regex(/^[\d+\s-]+$/, "Ingrese un número de teléfono válido"),
  email: z
    .string()
    .trim()
    .min(1, "El correo es obligatorio para el acceso del repartidor")
    .email("Correo electrónico inválido")
    .max(100, "Máximo 100 caracteres"),
  coverageAreaId: z.string().min(1, "Seleccione una zona de cobertura"),
  transportationTypeId: z.string().min(1, "Seleccione un tipo de transporte"),
  vehicleId: z.string().trim().max(30, "Máximo 30 caracteres").optional().or(z.literal("")),
  status: z.boolean(),
  currentAvailability: z.boolean(),
  entryDate: z.string().min(1, "La fecha de ingreso es obligatoria"),
  observations: z.string().max(500, "Máximo 500 caracteres").optional().or(z.literal("")),
});

export type DistributorFormValues = z.infer<typeof distributorSchema>;
