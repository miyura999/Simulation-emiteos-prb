import 'dotenv/config';
import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { auth } from './lib/auth';
import { usersRoute } from './routes/users';
import { asesoresRoute } from './routes/asesores';
import { clientesRoute } from './routes/clientes';
import { carterasRoute } from './routes/carteras';
import { acuerdosRoute } from './routes/acuerdos';
import { compromisosRoute } from './routes/compromisos';
import { kpisRoute } from './routes/kpis';
import { reportesRoute } from './routes/reportes';
import { createServer, IncomingMessage, ServerResponse } from 'node:http';

const PORT = parseInt(process.env.API_PORT || '3001');

const app = new Elysia()
  .use(cors())
  .get('/', () => ({ success: true, message: 'EMITEOS API v1.0' }))
  .use(usersRoute)
  .use(asesoresRoute)
  .use(clientesRoute)
  .use(carterasRoute)
  .use(acuerdosRoute)
  .use(compromisosRoute)
  .use(kpisRoute)
  .use(reportesRoute);

// Wrapper para convertir Node.js request/response a web standard Request/Response
async function listener(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  
  // Handle auth routes
  if (url.pathname.startsWith('/api/auth')) {
    const request = new Request(url.href, {
      method: req.method,
      headers: new Headers(req.headers as Record<string, string>),
    });
    
    const response = await auth.handler(request);
    
    res.statusCode = response.status;
    response.headers.forEach((value: string, key: string) => {
      res.setHeader(key, value);
    });
    
    const body = await response.text();
    res.end(body);
    return;
  }

  const request = new Request(url.href, {
    method: req.method,
    headers: new Headers(req.headers as Record<string, string>),
  });

  const response = await app.handle(request);

  res.statusCode = response.status;
  response.headers.forEach((value: string, key: string) => {
    res.setHeader(key, value);
  });

  const body = await response.text();
  res.end(body);
}

createServer(listener).listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});

export { app };
