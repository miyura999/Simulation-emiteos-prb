// @ts-nocheck
import type { Elysia } from 'elysia';
import { auth } from './auth';

interface Context {
  request: Request;
  set: any;
}

export async function isAuthenticated(app: Elysia) {
  return app.derive(async (context: Context) => {
    try {
      const session = await auth.api.getSession({
        headers: context.request.headers,
      });

      if (!session || !session.user) {
        context.set.status = 401;
        return { 
          user: null, 
          session: null,
          error: { code: 'UNAUTHORIZED', message: 'No authenticated session found' }
        };
      }

      return { user: session.user, session: session.session, error: null };
    } catch (error) {
      context.set.status = 401;
      return { 
        user: null, 
        session: null,
        error: { code: 'UNAUTHORIZED', message: 'Authentication failed' }
      };
    }
  });
}

export async function requireRole(roles: string[]) {
  return async (app: Elysia) => {
    return app.onBeforeHandle(async (context: Context) => {
      try {
        const session = await auth.api.getSession({
          headers: context.request.headers,
        });

        if (!session || !session.user) {
          context.set.status = 401;
          return {
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'No authenticated user' }
          };
        }

        const userRole = (session.user as any)?.role;
        if (!userRole || !roles.includes(userRole)) {
          context.set.status = 403;
          return {
            success: false,
            error: { code: 'FORBIDDEN', message: `This action requires one of these roles: ${roles.join(', ')}` }
          };
        }
      } catch (error) {
        context.set.status = 401;
        return {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication failed' }
        };
      }
    });
  };
}
