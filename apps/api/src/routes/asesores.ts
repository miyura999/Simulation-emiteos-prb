import { Elysia, t } from 'elysia';
import { prisma, auditLocalStorage, UserRole, Turno } from '@emiteos/db';
import { isAuthenticated, requireRole } from '../lib/auth-middleware';
import { z } from 'zod';

// Schemas
const createAsesorSchema = z.object({
  userId: z.string().cuid(),
  turno: z.enum(['MANANA', 'TARDE', 'NOCHE']),
  zonaAsignada: z.string().min(1),
});

const updateAsesorSchema = createAsesorSchema.partial();

export const asesoresRoute = new Elysia({ prefix: '/asesores' })
  .use(isAuthenticated)
  // GET all asesores with cursor pagination
  .get('/', async ({ query }) => {
    const { cursor, limit = 20 } = query;
    
    const asesores = await prisma.asesor.findMany({
      take: parseInt(limit as string),
      ...(cursor ? { skip: 1, cursor: { id: cursor as string } } : {}),
      include: { 
        user: {
          select: { 
            id: true, 
            email: true, 
            username: true, 
            role: true, 
            isActive: true,
            deletedAt: true 
          } 
        },
        acuerdos: true,
        kpis: true,
      },
    });

    const nextCursor = asesores.length === parseInt(limit as string) 
      ? asesores[asesores.length - 1].id 
      : null;

    return {
      success: true,
      data: asesores,
      meta: {
        nextCursor,
        total: await prisma.asesor.count(),
      },
    };
  }, {
    query: t.Object({
      cursor: t.Optional(t.String()),
      limit: t.Optional(t.String()),
    }),
  })
  // GET single asesor by ID
  .get('/:id', async ({ params, set }) => {
    const asesor = await prisma.asesor.findUnique({
      where: { id: params.id },
      include: { 
        user: {
          select: { 
            id: true, 
            email: true, 
            username: true, 
            role: true, 
            isActive: true 
          } 
        },
        acuerdos: { include: { cartera: true, compromisos: true } },
        kpis: true,
      },
    });
    
    if (!asesor) {
      set.status = 404;
      return { success: false, error: { code: 'NOT_FOUND', message: 'Asesor no encontrado' } };
    }
    
    return { success: true, data: asesor };
  })
  // POST create asesor (ADMIN/SUPERVISOR only)
  .use(requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]))
  .post('/', async ({ body, user, set }: any) => {
    try {
      const data = createAsesorSchema.parse(body);
      
      return await auditLocalStorage.run({ userId: user.id }, async () => {
        // Verify user exists and has ASESOR role
        const userExists = await prisma.user.findUnique({
          where: { id: data.userId },
        });

        if (!userExists) {
          set.status = 404;
          return { success: false, error: { code: 'NOT_FOUND', message: 'Usuario no encontrado' } };
        }

        if (userExists.role !== UserRole.ASESOR) {
          set.status = 400;
          return { success: false, error: { code: 'INVALID_ROLE', message: 'El usuario debe tener rol ASESOR' } };
        }

        // Check if asesor profile already exists
        const existingAsesor = await prisma.asesor.findUnique({
          where: { userId: data.userId },
        });

        if (existingAsesor) {
          set.status = 409;
          return { success: false, error: { code: 'CONFLICT', message: 'El usuario ya tiene un perfil de asesor' } };
        }

        const newAsesor = await prisma.asesor.create({
          data: {
            userId: data.userId,
            turno: data.turno as typeof Turno,
            zonaAsignada: data.zonaAsignada,
          },
          include: { user: true },
        });

        return { success: true, data: newAsesor };
      });
    } catch (error: any) {
      set.status = 400;
      return { 
        success: false, 
        error: { 
          code: 'VALIDATION_ERROR', 
          message: error.message 
        } 
      };
    }
  })
  // PATCH update asesor
  .patch('/:id', async ({ params, body, user, set }: any) => {
    try {
      const data = updateAsesorSchema.parse(body);

      return await auditLocalStorage.run({ userId: user.id }, async () => {
        const asesor = await prisma.asesor.findUnique({
          where: { id: params.id },
        });

        if (!asesor) {
          set.status = 404;
          return { success: false, error: { code: 'NOT_FOUND', message: 'Asesor no encontrado' } };
        }

        const updatedAsesor = await prisma.asesor.update({
          where: { id: params.id },
          data,
          include: { user: true, acuerdos: true, kpis: true },
        });

        return { success: true, data: updatedAsesor };
      });
    } catch (error: any) {
      set.status = 400;
      return { 
        success: false, 
        error: { 
          code: 'VALIDATION_ERROR', 
          message: error.message 
        } 
      };
    }
  })
  // GET asesor KPI summary
  .get('/:id/kpi-summary', async ({ params, set }) => {
    const asesor = await prisma.asesor.findUnique({
      where: { id: params.id },
      include: { kpis: true },
    });

    if (!asesor) {
      set.status = 404;
      return { success: false, error: { code: 'NOT_FOUND', message: 'Asesor no encontrado' } };
    }

    // Calculate summary
    const totalMeta = asesor.kpis.reduce((sum, kpi) => sum + Number(kpi.metaCarteraRecuperada), 0);
    const totalRecuperado = asesor.kpis.reduce((sum, kpi) => sum + Number(kpi.carteraRecuperadaReal), 0);
    const totalAcuerdos = asesor.kpis.reduce((sum, kpi) => sum + kpi.acuerdosRealizados, 0);
    const totalCompromisos = asesor.kpis.reduce((sum, kpi) => sum + kpi.compromisosCumplidos, 0);

    return {
      success: true,
      data: {
        asesorId: asesor.id,
        totalMeta,
        totalRecuperado,
        porcentajeCumplimiento: totalMeta > 0 ? (totalRecuperado / totalMeta) * 100 : 0,
        totalAcuerdos,
        totalCompromisos,
        kpisCount: asesor.kpis.length,
      },
    };
  });
