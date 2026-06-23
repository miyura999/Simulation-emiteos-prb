// @ts-nocheck
import { Prisma, PrismaClient, UserRole, Turno, ClienteEstado, CarteraEstado, AcuerdoEstado, CompromisoEstado } from '@prisma/client';
import { AsyncLocalStorage } from 'node:async_hooks';

interface AuditContext {
  userId?: string;
  ip?: string;
}

export const auditLocalStorage = new AsyncLocalStorage<AuditContext>();

const prismaClient = new PrismaClient();

// Soft delete middleware
// @ts-ignore - Complex Prisma extension type
const softDeleteMiddleware: any = prismaClient.$extends({
  query: {
    $allModels: {
      async findMany(this: any, { model, operation, args, query }: any): Promise<any> {
        if (['User', 'ClienteCorporativo', 'ApiKey', 'AcuerdoDePago'].includes(model)) {
          args.where = { ...args.where, deletedAt: null };
        }
        return query(args);
      },
      async findFirst(this: any, { model, operation, args, query }: any): Promise<any> {
        if (['User', 'ClienteCorporativo', 'ApiKey', 'AcuerdoDePago'].includes(model)) {
          args.where = { ...args.where, deletedAt: null };
        }
        return query(args);
      },
      async delete(this: any, { model, operation, args, query }: any): Promise<any> {
        if (['User', 'ClienteCorporativo', 'ApiKey', 'AcuerdoDePago'].includes(model)) {
          // Convertir delete a update (soft delete)
          const where = args.where || {};
          return await softDeleteMiddleware[model].update({
            ...args,
            where,
            data: { deletedAt: new Date() },
          });
        }
        return query(args);
      },
    },
  },
});

// Audit log middleware
const prisma: any = softDeleteMiddleware.$extends({
  query: {
    $allModels: {
      async $allOperations(this: any, { model, operation, args, query }: any): Promise<any> {
        const result = await query(args);
        if (model !== 'AuditLog') {
          const context = auditLocalStorage.getStore();
          if (context && ['create', 'update', 'delete'].includes(operation)) {
            // Extract entity ID safely
            let entidadId = '';
            if (operation === 'create') {
              // @ts-ignore - safe access
              entidadId = String(result.id || '');
            } else if ('where' in args && args.where && 'id' in args.where) {
              // @ts-ignore - safe access
              entidadId = String(args.where.id);
            }
            
            // Capture previous and new values
            let valorAnterior = Prisma.JsonNull;
            let valorNuevo = Prisma.JsonNull;
            
            if (operation === 'update' && 'data' in args) {
              valorNuevo = args.data;
            } else if (operation === 'create' && 'data' in args) {
              valorNuevo = args.data;
            }
            
            await prismaClient.auditLog.create({
              data: {
                userId: context.userId,
                ip: context.ip,
                accion: operation.toUpperCase(),
                entidad: model,
                entidadId,
                valorAnterior,
                valorNuevo,
              },
            });
          }
        }
        return result;
      },
    },
  },
});

export { prisma, UserRole, Turno, ClienteEstado, CarteraEstado, AcuerdoEstado, CompromisoEstado };
export type { User } from '@prisma/client';

export default prisma;
