import { Elysia, t } from 'elysia';
import { prisma, auditLocalStorage, UserRole, CarteraEstado, AcuerdoEstado, CompromisoEstado } from '@emiteos/db';
import { isAuthenticated, requireRole } from '../lib/auth-middleware';
import { createAcuerdoSchema } from '@emiteos/validators';

export const acuerdosRoute = new Elysia({ prefix: '/acuerdos' })
  .use(isAuthenticated)
  .get('/', async ({ query }) => {
    const { cursor, limit = 20, carteraId } = query;
    const where: any = {};
    if (carteraId) where.carteraId = carteraId;

    const acuerdos = await prisma.acuerdoDePago.findMany({
      take: parseInt(limit as string),
      ...(cursor ? { skip: 1, cursor: { id: cursor as string } } : {}),
      where,
      include: { cartera: true, asesor: true, compromisos: true },
    });

    const nextCursor = acuerdos.length === parseInt(limit as string) ? acuerdos[acuerdos.length - 1].id : null;

    return {
      data: acuerdos,
      nextCursor,
      total: await prisma.acuerdoDePago.count({ where }),
    };
  }, {
    query: t.Object({
      cursor: t.Optional(t.String()),
      limit: t.Optional(t.String()),
      carteraId: t.Optional(t.String()),
    }),
  })
  .get('/:id', async ({ params, set }) => {
    const acuerdo = await prisma.acuerdoDePago.findUnique({
      where: { id: params.id },
      include: { cartera: true, asesor: true, compromisos: true },
    });
    if (!acuerdo) {
      set.status = 404;
      return { error: 'Acuerdo no encontrado' };
    }
    return { data: acuerdo };
  })
  .use(requireRole([UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.ASESOR]))
  .post('/', async ({ body, user }: any) => {
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const data = createAcuerdoSchema.parse(body);

      const newAcuerdo = await prisma.$transaction(async (tx) => {
        const acuerdo = await tx.acuerdoDePago.create({ 
          data: {
            ...data,
            estado: AcuerdoEstado.VIGENTE
          } 
        });

        // Generar compromisos de pago automáticamente
        const valorCuota = Number(acuerdo.valorAcordado) / acuerdo.numeroCuotas;
        const compromisos = [];
        for (let i = 0; i < acuerdo.numeroCuotas; i++) {
          const fecha = new Date(acuerdo.fechaAcuerdo);
          fecha.setMonth(fecha.getMonth() + i + 1); // Cuotas mensuales

          compromisos.push({
            acuerdoId: acuerdo.id,
            fechaCompromiso: fecha,
            valorComprometido: valorCuota,
            estado: CompromisoEstado.PENDIENTE
          });
        }

        await tx.compromisoDePago.createMany({ data: compromisos });

        // Actualizar estado de la cartera
        await tx.cartera.update({
          where: { id: acuerdo.carteraId },
          data: { estado: CarteraEstado.EN_ACUERDO },
        });

        return acuerdo;
      });

      return { data: newAcuerdo };
    });
  });
