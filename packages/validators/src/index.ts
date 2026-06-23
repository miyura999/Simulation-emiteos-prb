import { z } from 'zod';

// Auth Schemas
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z.string().min(6),
});

// User Schemas
export const createUserSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3),
  password: z.string().min(6),
  role: z.enum(['ADMIN', 'SUPERVISOR', 'ASESOR']),
  name: z.string().optional(),
});

export const updateUserSchema = z.object({
  email: z.string().email().optional(),
  username: z.string().min(3).optional(),
  isActive: z.boolean().optional(),
  role: z.enum(['ADMIN', 'SUPERVISOR', 'ASESOR']).optional(),
  password: z.string().min(6).optional(),
  name: z.string().optional(),
});

// Asesor Schemas
export const createAsesorSchema = z.object({
  userId: z.string().cuid(),
  turno: z.enum(['MANANA', 'TARDE', 'NOCHE']),
  zonaAsignada: z.string().min(1),
});

export const updateAsesorSchema = createAsesorSchema.partial();

// Cliente Corporativo Schemas
export const createClienteSchema = z.object({
  razonSocial: z.string().min(1),
  nit: z.string().min(1),
  contactoPrincipal: z.string().min(1),
  telefono: z.string().min(1),
  email: z.string().email(),
  direccion: z.string().min(1),
  ciudad: z.string().min(1),
  estado: z.enum(['ACTIVO', 'INACTIVO']),
});

export const updateClienteSchema = createClienteSchema.partial();

// Cartera Schemas
export const createCarteraSchema = z.object({
  clienteId: z.string().cuid(),
  obligacionId: z.string().min(1),
  valorCapital: z.coerce.number().positive(),
  fechaVencimiento: z.coerce.date(),
});

export const updateCarteraSchema = createCarteraSchema.partial();

// Acuerdo de Pago Schemas
export const createAcuerdoSchema = z.object({
  carteraId: z.string().cuid(),
  asesorId: z.string().cuid(),
  fechaAcuerdo: z.coerce.date(),
  valorAcordado: z.coerce.number().positive(),
  numeroCuotas: z.number().int().positive(),
  observaciones: z.string().optional(),
  documentoUrl: z.string().url().optional(),
});

export const updateAcuerdoSchema = createAcuerdoSchema.partial();

// Compromiso de Pago Schemas
export const createCompromisoSchema = z.object({
  acuerdoId: z.string().cuid(),
  fechaCompromiso: z.coerce.date(),
  valorComprometido: z.coerce.number().positive(),
});

export const registrarPagoSchema = z.object({
  compromisoId: z.string().cuid(),
  fechaPago: z.coerce.date(),
  valorPagado: z.coerce.number().positive(),
});

export const reprogramarCompromisoSchema = z.object({
  nuevaFecha: z.coerce.date(),
  motivo: z.string().min(1),
});

// KPI Schemas
export const createKPISchema = z.object({
  asesorId: z.string().cuid(),
  periodo: z.string().regex(/^\d{4}-\d{2}$/), // YYYY-MM format
  metaCarteraRecuperada: z.coerce.number().nonnegative(),
});

export const updateKPISchema = createKPISchema.partial();

// Pagination Schemas
export const paginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().default(20),
});
