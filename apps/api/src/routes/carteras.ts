import { Elysia, t } from 'elysia';
import { prisma, auditLocalStorage, UserRole, CarteraEstado } from '@emiteos/db';
import { isAuthenticated, requireRole } from '../lib/auth-middleware';
import { createCarteraSchema } from '@emiteos/validators';

export const carterasRoute = new Elysia({ prefix: '/carteras' })
  .use(isAuthenticated)
  .get('/', async ({ query }) => {
    const { cursor, limit = 20, clienteId } = query;
    const where: any = {};
    if (clienteId) where.clienteId = clienteId;

    const carteras = await prisma.cartera.findMany({
      take: parseInt(limit as string),
      ...(cursor ? { skip: 1, cursor: { id: cursor as string } } : {}),
      where,
      include: { cliente: true },
    });

    const nextCursor = carteras.length === parseInt(limit as string) ? carteras[carteras.length - 1].id : null;

    return {
      data: carteras,
      nextCursor,
      total: await prisma.cartera.count({ where }),
    };
  }, {
    query: t.Object({
      cursor: t.Optional(t.String()),
      limit: t.Optional(t.String()),
      clienteId: t.Optional(t.String()),
    }),
  })
  .get('/:id', async ({ params, set }) => {
    const cartera = await prisma.cartera.findUnique({
      where: { id: params.id },
      include: { cliente: true, acuerdos: true },
    });
    if (!cartera) {
      set.status = 404;
      return { error: 'Cartera no encontrada' };
    }
    return { data: cartera };
  })
  .use(requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]))
  .post('/', async ({ body, user }: any) => {
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const data = createCarteraSchema.parse(body);
      const newCartera = await prisma.cartera.create({ 
        data: {
          ...data,
          valorMora: 0,
          tasaMoraVigente: 0.015, // 1.5% por defecto
          estado: CarteraEstado.PENDIENTE
        } 
      });
      return { data: newCartera };
    });
  })
  // Endpoint para calcular mora
  .get('/:id/mora', async ({ params, set }) => {
    const cartera = await prisma.cartera.findUnique({
      where: { id: params.id },
    });
    if (!cartera) {
      set.status = 404;
      return { error: 'Cartera no encontrada' };
    }

    // Llamar a la API de SuperFinanciera de Colombia para obtener la tasa de mora
    // Por ahora, usamos tasa por defecto (0.015 → 1.5%)
    const tasaMora = cartera.tasaMoraVigente;

    const diasMora = Math.max(0, Math.floor((new Date().getTime() - cartera.fechaVencimiento.getTime()) / (1000 * 60 * 60 * 24)));
    const valorMora = Number(cartera.valorCapital) * Number(tasaMora) * diasMora;

    const result = {
      diasMora,
      tasaMora: Number(tasaMora),
      valorMora,
      total: Number(cartera.valorCapital) + valorMora,
    };

    return { data: result };
  });
