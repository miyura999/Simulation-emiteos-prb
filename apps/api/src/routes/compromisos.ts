import { Elysia, t } from 'elysia';
import { prisma, auditLocalStorage, UserRole, CompromisoEstado } from '@emiteos/db';
import { isAuthenticated, requireRole } from '../lib/auth-middleware';
import { registrarPagoSchema } from '@emiteos/validators';

export const compromisosRoute = new Elysia({ prefix: '/compromisos' })
  .use(isAuthenticated)
  .get('/', async ({ query }: { query: { cursor?: string; limit?: string; acuerdoId?: string } }) => {
    const { cursor, limit = 20, acuerdoId } = query;
    const where: any = {};
    if (acuerdoId) where.acuerdoId = acuerdoId;

    const compromisos = await prisma.compromisoDePago.findMany({
      take: parseInt(limit as string),
      ...(cursor ? { skip: 1, cursor: { id: cursor as string } } : {}),
      where,
      include: { acuerdo: true },
    });

    const nextCursor = compromisos.length === parseInt(limit as string) ? compromisos[compromisos.length - 1].id : null;

    return {
      data: compromisos,
      nextCursor,
      total: await prisma.compromisoDePago.count({ where }),
    };
  }, {
    query: t.Object({
      cursor: t.Optional(t.String()),
      limit: t.Optional(t.String()),
      acuerdoId: t.Optional(t.String()),
    }),
  })
  .get('/:id', async ({ params, set }: { params: { id: string }; set: { status: (status: number) => void } }) => {
    const compromiso = await prisma.compromisoDePago.findUnique({
      where: { id: params.id },
      include: { acuerdo: true },
    });
    if (!compromiso) {
      set.status = 404;
      return { error: 'Compromiso no encontrado' };
    }
    return { data: compromiso };
  })
  .use(requireRole([UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.ASESOR]))
  // Registrar pago
  .post('/:id/pago', async ({ params, body, user }: any) => {
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const data = registrarPagoSchema.parse(body);

      const compromiso = await prisma.compromisoDePago.findUnique({
        where: { id: params.id },
      });
      if (!compromiso) {
        return { error: 'Compromiso no encontrado' };
      }

      const updatedCompromiso = await prisma.compromisoDePago.update({
        where: { id: params.id },
        data: {
          estado: Number(data.valorPagado) >= Number(compromiso.valorComprometido) 
            ? CompromisoEstado.CUMPLIDO 
            : CompromisoEstado.PENDIENTE,
          valorPagado: data.valorPagado,
          fechaPago: data.fechaPago,
        },
      });

      return { data: updatedCompromiso };
    });
  })
  // Reprogramar
  .patch('/:id/reprogramar', async ({ params, body, user }: any) => {
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const { nuevaFecha, motivo } = body as any;

      const updatedCompromiso = await prisma.compromisoDePago.update({
        where: { id: params.id },
        data: {
          fechaCompromiso: new Date(nuevaFecha),
          motivoReprogramacion: motivo,
        },
      });

      return { data: updatedCompromiso };
    });
  });
