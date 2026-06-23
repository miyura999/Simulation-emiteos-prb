import { Elysia, t } from 'elysia';
import { prisma, auditLocalStorage, UserRole, ClienteEstado } from '@emiteos/db';
import { isAuthenticated, requireRole } from '../lib/auth-middleware';
import { createClienteSchema, updateClienteSchema } from '@emiteos/validators';

export const clientesRoute = new Elysia({ prefix: '/clientes' })
  .use(isAuthenticated)
  .get('/', async ({ query, user }: any) => {
    // @ts-ignore - user is added by isAuthenticated middleware
    const { cursor, limit = 20, estado, ciudad } = query;
    const where: any = { deletedAt: null };

    if (estado) where.estado = estado;
    if (ciudad) where.ciudad = ciudad;

    // Si es asesor, filtrar por zona asignada (simplificado)
    // @ts-ignore - user is added by isAuthenticated middleware
    if (user.role === UserRole.ASESOR) {
      // @ts-ignore - user is added by isAuthenticated middleware
      const asesor = await prisma.asesor.findFirst({ where: { userId: user.id } });
      if (asesor) {
        // Aquí podrías filtrar clientes por zona
      }
    }

    const clientes = await prisma.clienteCorporativo.findMany({
      take: parseInt(limit as string),
      ...(cursor ? { skip: 1, cursor: { id: cursor as string } } : {}),
      where,
      include: { carteras: true },
    });

    const nextCursor = clientes.length === parseInt(limit as string) ? clientes[clientes.length - 1].id : null;

    return {
      data: clientes,
      nextCursor,
      total: await prisma.clienteCorporativo.count({ where }),
    };
  }, {
    query: t.Object({
      cursor: t.Optional(t.String()),
      limit: t.Optional(t.String()),
      estado: t.Optional(t.Enum(ClienteEstado)),
      ciudad: t.Optional(t.String()),
    }),
  })
  .get('/:id', async ({ params, set }) => {
    const cliente = await prisma.clienteCorporativo.findUnique({
      where: { id: params.id, deletedAt: null },
      include: { carteras: true },
    });
    if (!cliente) {
      set.status = 404;
      return { error: 'Cliente no encontrado' };
    }
    return { data: cliente };
  })
  .use(requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]))
  .post('/', async ({ body, user }: any) => {
    // @ts-ignore - user is added by isAuthenticated middleware
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const data = createClienteSchema.parse(body);
      const newCliente = await prisma.clienteCorporativo.create({ data });
      return { data: newCliente };
    });
  })
  .patch('/:id', async ({ params, body, user }: any) => {
    // @ts-ignore - user is added by isAuthenticated middleware
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const data = updateClienteSchema.parse(body);
      const updatedCliente = await prisma.clienteCorporativo.update({
        where: { id: params.id },
        data,
      });
      return { data: updatedCliente };
    });
  })
  .delete('/:id', async ({ params, user, set }: any) => {
    // @ts-ignore - user is added by isAuthenticated middleware
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      await prisma.clienteCorporativo.delete({ where: { id: params.id } });
      set.status = 204;
      return {};
    });
  });
