import { Elysia, t } from 'elysia';
import { prisma, auditLocalStorage, UserRole } from '@emiteos/db';
import { isAuthenticated, requireRole } from '../lib/auth-middleware';
import { storage } from '@emiteos/storage';

export const reportesRoute = new Elysia({ prefix: '/reportes' })
  .use(isAuthenticated)
  .get('/', async ({ query }) => {
    const { cursor, limit = 20, userId } = query;
    const where: any = {};
    if (userId) where.userId = userId;

    const reportes = await prisma.reporte.findMany({
      take: parseInt(limit as string),
      ...(cursor ? { skip: 1, cursor: { id: cursor as string } } : {}),
      where,
      include: { user: true },
    });

    const nextCursor = reportes.length === parseInt(limit as string) ? reportes[reportes.length - 1].id : null;

    return {
      data: reportes,
      nextCursor,
      total: await prisma.reporte.count({ where }),
    };
  }, {
    query: t.Object({
      cursor: t.Optional(t.String()),
      limit: t.Optional(t.String()),
      userId: t.Optional(t.String()),
    }),
  })
  .get('/:id', async ({ params, set }) => {
    const reporte = await prisma.reporte.findUnique({
      where: { id: params.id },
      include: { user: true },
    });
    if (!reporte) {
      set.status = 404;
      return { error: 'Reporte no encontrado' };
    }
    return { data: reporte };
  })
  .use(requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]))
  .post('/', async ({ body, user }: any) => {
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const { nombre, tipo } = body as any;
      const nuevoReporte = await prisma.reporte.create({
        data: {
          nombre,
          tipo,
          userId: user.id,
          estado: 'PENDIENTE',
        },
      });

      // Aquí podríamos agregar un job a BullMQ para generar el reporte en background
      // Por ahora, simulamos la generación del reporte
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Actualizar reporte como completado (en un escenario real, esto se haría desde el worker)
      const reporteCompletado = await prisma.reporte.update({
        where: { id: nuevoReporte.id },
        data: { estado: 'COMPLETADO' },
      });

      return { data: reporteCompletado };
    });
  })
  // Obtener URL firmada para descargar el reporte
  .get('/:id/download-url', async ({ params, set }) => {
    const reporte = await prisma.reporte.findUnique({
      where: { id: params.id },
    });
    if (!reporte) {
      set.status = 404;
      return { error: 'Reporte no encontrado' };
    }
    if (!reporte.archivoUrl) {
      set.status = 400;
      return { error: 'Reporte no tiene archivo' };
    }

    // Obtener URL firmada desde el paquete storage
    const signedUrl = await storage.getSignedDownloadUrl(reporte.archivoUrl);
    return { data: { url: signedUrl } };
  });
