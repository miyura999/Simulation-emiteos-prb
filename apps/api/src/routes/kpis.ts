import { Elysia, t } from 'elysia';
import { prisma, auditLocalStorage, UserRole, CompromisoEstado } from '@emiteos/db';
import { isAuthenticated, requireRole } from '../lib/auth-middleware';
import { createKPISchema } from '@emiteos/validators';

export const kpisRoute = new Elysia({ prefix: '/kpis' })
  .use(isAuthenticated)
  .get('/', async ({ query }) => {
    const { cursor, limit = 20, asesorId } = query;
    const where: any = {};
    if (asesorId) where.asesorId = asesorId;

    const kpis = await prisma.kPI.findMany({
      take: parseInt(limit as string),
      ...(cursor ? { skip: 1, cursor: { id: cursor as string } } : {}),
      where,
      include: { asesor: true },
    });

    const nextCursor = kpis.length === parseInt(limit as string) ? kpis[kpis.length - 1].id : null;

    return {
      data: kpis,
      nextCursor,
      total: await prisma.kPI.count({ where }),
    };
  }, {
    query: t.Object({
      cursor: t.Optional(t.String()),
      limit: t.Optional(t.String()),
      asesorId: t.Optional(t.String()),
    }),
  })
  .get('/:id', async ({ params, set }) => {
    const kpi = await prisma.kPI.findUnique({
      where: { id: params.id },
      include: { asesor: true },
    });
    if (!kpi) {
      set.status = 404;
      return { error: 'KPI no encontrado' };
    }
    return { data: kpi };
  })
  .use(requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]))
  .post('/', async ({ body, user }: any) => {
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const data = createKPISchema.parse(body);
      const newKPI = await prisma.kPI.create({ 
        data: {
          ...data,
          carteraRecuperadaReal: 0,
          acuerdosRealizados: 0,
          compromisosCumplidos: 0,
          porcentajeCumplimiento: 0
        } 
      });
      return { data: newKPI };
    });
  })
  // Ranking de asesores
  .get('/ranking', async ({ query }) => {
    const { periodo } = query;
    const where: any = {};
    if (periodo) where.periodo = periodo;

    const kpis = await prisma.kPI.findMany({
      where,
      include: { asesor: { include: { user: true } } },
    });

    // Calcular porcentaje de cumplimiento y ordenar
    const rankingPromises = kpis.map(async (kpi) => {
      const totalPagos = await prisma.compromisoDePago.count({
        where: {
          acuerdo: { asesorId: kpi.asesorId },
          estado: CompromisoEstado.CUMPLIDO,
        },
      });
      const totalCompromisos = await prisma.compromisoDePago.count({
        where: {
          acuerdo: { asesorId: kpi.asesorId },
        },
      });
      const cumplimiento = totalCompromisos > 0 ? (Number(totalPagos) / Number(totalCompromisos)) * 100 : 0;

      return {
        ...kpi,
        porcentajeCumplimiento: cumplimiento,
      };
    });

    const ranking = await Promise.all(rankingPromises);
    ranking.sort((a, b) => b.porcentajeCumplimiento - a.porcentajeCumplimiento);

    return { data: ranking };
  });
