import { Elysia, t } from 'elysia';
import { prisma, auditLocalStorage, UserRole } from '@emiteos/db';
import { isAuthenticated } from '../lib/auth-middleware';
import { requireRole } from '../lib/auth-middleware';
import { createUserSchema, updateUserSchema } from '@emiteos/validators';
import bcrypt from 'bcrypt';

export const usersRoute = new Elysia({ prefix: '/users' })
  .use(isAuthenticated)
  .use(requireRole([UserRole.ADMIN]))
  .get('/', async ({ query }) => {
    const { cursor, limit = 20 } = query;
    const users = await prisma.user.findMany({
      take: parseInt(limit as string),
      ...(cursor ? { skip: 1, cursor: { id: cursor as string } } : {}),
      where: { deletedAt: null },
    });

    const nextCursor = users.length === parseInt(limit as string) ? users[users.length - 1].id : null;

    return {
      data: users,
      nextCursor,
      total: await prisma.user.count({ where: { deletedAt: null } }),
    };
  }, {
    query: t.Object({
      cursor: t.Optional(t.String()),
      limit: t.Optional(t.String()),
    }),
  })
  .get('/:id', async ({ params, set }) => {
    const user = await prisma.user.findUnique({
      where: { id: params.id, deletedAt: null },
      include: { asesor: true, apiKeys: { where: { deletedAt: null } } },
    });
    if (!user) {
      set.status = 404;
      return { error: 'Usuario no encontrado' };
    }
    return { data: user };
  })
  .post('/', async ({ body, user }: any) => {
    // @ts-ignore - user is added by isAuthenticated middleware
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const data = createUserSchema.parse(body);
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const newUser = await prisma.user.create({
        data: { ...data, passwordHash: hashedPassword },
      });
      return { data: newUser };
    });
  })
  .patch('/:id', async ({ params, body, user }: any) => {
    // @ts-ignore - user is added by isAuthenticated middleware
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const data = updateUserSchema.parse(body);
      const updatedUser = await prisma.user.update({
        where: { id: params.id },
        data: { ...data, passwordHash: data.password ? await bcrypt.hash(data.password, 10) : undefined },
      });
      return { data: updatedUser };
    });
  })
  .delete('/:id', async ({ params, user, set }: any) => {
    // @ts-ignore - user is added by isAuthenticated middleware
    return await auditLocalStorage.run({ userId: user.id }, async () => {
      const deletedUser = await prisma.user.delete({
        where: { id: params.id },
      });
      set.status = 204;
      return {};
    });
  });
