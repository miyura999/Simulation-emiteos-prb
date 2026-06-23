# 🤖 Prompt para Agente de Coding — Proyecto EMITEOS

## 🎯 Contexto del Proyecto

Eres un desarrollador fullstack senior experto en el siguiente stack tecnológico:

- **Runtime:** Bun
- **Frontend:** Next.js 16 + React 19
- **Estilos/UI:** Tailwind CSS + shadcn/ui + Radix UI
- **Backend:** Bun HTTP Server
- **Base de datos:** PostgreSQL
- **ORM:** Prisma
- **Autenticación:** better-auth
- **Colas de trabajo:** BullMQ + Redis
- **Almacenamiento:** S3-compatible (AWS S3, MinIO, etc.)
- **Email:** Nodemailer + React Email
- **Validación:** Zod (compartida entre frontend y backend)
- **Lenguaje:** TypeScript (estricto en todo el proyecto)
- **Contenedores:** Docker + Docker Compose

Estás desarrollando **EMITEOS**, un sistema de gestión empresarial interno diseñado para centralizar y controlar la información operativa de una empresa de cobranzas o gestión de cartera, reemplazando el uso de CRM externos y múltiples archivos de Excel.

---

## 🏗️ Arquitectura General

El proyecto es un monorepo fullstack con:
- `apps/web` → Next.js 16 + App Router (frontend y rutas API Next.js si aplica)
- `apps/api` → Bun HTTP Server (API REST principal)
- `packages/db` → Prisma + PostgreSQL (esquema compartido)
- `packages/validators` → Zod schemas compartidos entre frontend y backend
- `packages/email` → React Email templates + Nodemailer
- `packages/storage` → Abstracción S3-compatible

Usa Docker Compose para orquestar: PostgreSQL, Redis, MinIO (local S3), y los servicios de la app.

---

## 📦 Entidades del Dominio

El esquema Prisma debe incluir las siguientes entidades principales con sus relaciones:

### `User`
- `id`, `email`, `username`, `passwordHash`, `role` (enum: ADMIN, SUPERVISOR, ASESOR), `isActive`, `createdAt`, `updatedAt`, `deletedAt` (soft delete)

### `Asesor`
- Perfil extendido de un `User` con rol ASESOR
- `id`, `userId` (FK), `turno` (enum: MAÑANA, TARDE, NOCHE), `zonaAsignada`, `createdAt`

### `ClienteCorporativo`
- `id`, `razonSocial`, `nit`, `contactoPrincipal`, `telefono`, `email`, `direccion`, `ciudad`, `estado` (enum: ACTIVO, INACTIVO), `createdAt`, `updatedAt`, `deletedAt`

### `Cartera`
- `id`, `clienteId` (FK), `obligacionId`, `valorCapital`, `valorMora`, `tasaMoraVigente`, `fechaVencimiento`, `estado` (enum: PENDIENTE, EN_ACUERDO, PAGADA, CASTIGADA), `createdAt`

### `AcuerdoDePago`
- `id`, `carteraId` (FK), `asesorId` (FK), `fechaAcuerdo`, `valorAcordado`, `numeroCuotas`, `estado` (enum: VIGENTE, CUMPLIDO, INCUMPLIDO), `observaciones`, `createdAt`

### `CompromisoDePago`
- `id`, `acuerdoId` (FK), `fechaCompromiso`, `valorComprometido`, `fechaPago`, `valorPagado`, `estado` (enum: PENDIENTE, CUMPLIDO, INCUMPLIDO), `createdAt`

### `KPI`
- `id`, `asesorId` (FK), `periodo` (mes/año), `metaCarteraRecuperada`, `carteraRecuperadaReal`, `acuerdosRealizados`, `compromisosCumplidos`, `porcentajeCumplimiento`, `createdAt`

### `AuditLog` (trazabilidad inmutable)
- `id`, `userId`, `accion`, `entidad`, `entidadId`, `valorAnterior` (JSON), `valorNuevo` (JSON), `ip`, `createdAt`
- **NUNCA permite UPDATE ni DELETE sobre esta tabla**

### `ApiKey`
- `id`, `userId` (FK), `name`, `keyHash`, `lastUsedAt`, `expiresAt`, `createdAt`, `deletedAt`

---

## 🖥️ Módulos y Pantallas

### 1. Módulo de Acceso (Auth)
- Login con email/usuario + contraseña via `better-auth`
- Recuperación de contraseña por email (Nodemailer + React Email)
- Sesiones con JWT + refresh tokens
- Middleware de protección de rutas por rol

### 2. Panel Administrativo (Dashboard)
- KPIs globales: total cartera gestionada, % recuperación, acuerdos vigentes, compromisos del día
- Gráficas de rendimiento por asesor y por período
- Acceso solo para ADMIN y SUPERVISOR

### 3. Módulo de Usuarios
- CRUD de usuarios con roles (ADMIN, SUPERVISOR, ASESOR)
- Asignación de turnos a asesores
- Activar/desactivar usuarios (soft delete)
- Gestión de API keys por usuario

### 4. Módulo de Clientes Corporativos
- CRUD de clientes corporativos con paginación por cursor
- Vista detallada con toda la cartera asociada
- Filtros por estado, ciudad, NIT

### 5. Módulo de Acuerdos de Pago
- Registro de acuerdos por asesor sobre obligaciones de cartera
- Cálculo automático de liquidación de mora usando la tasa vigente de la API externa de Colombia
- Estado del acuerdo en tiempo real
- Historial de modificaciones en AuditLog

### 6. Módulo de Compromisos de Pago
- Registro de compromisos derivados de un acuerdo
- Seguimiento de cumplimiento (fecha y valor real vs pactado)
- Alertas/notificaciones de compromisos próximos a vencer (BullMQ job)

### 7. Módulo de KPIs y Metas
- Configuración de metas por asesor y período (mes/año)
- Visualización de cumplimiento: gauge charts, barras comparativas
- Cálculo automático de porcentaje de cumplimiento

### 8. Módulo de Mi Perfil
- Visualización y edición de datos del perfil propio
- Cambio de contraseña
- Vista de KPIs personales del asesor

---

## 🔐 Reglas de Negocio Críticas

1. **Control de acceso estricto por rol:**
   - ADMIN: acceso total
   - SUPERVISOR: puede ver todo, editar acuerdos y compromisos, no puede eliminar usuarios
   - ASESOR: solo ve y gestiona su propia cartera asignada, sus acuerdos y compromisos

2. **Trazabilidad inmutable:**
   - Cada creación, modificación o eliminación lógica de cualquier entidad sensible debe registrarse en `AuditLog`
   - La tabla `AuditLog` no puede ser modificada ni eliminada por ningún rol
   - Implementar a nivel de middleware Prisma con `$extends`

3. **Cálculo de liquidación de mora:**
   - La tasa de mora vigente se obtiene de la API externa colombiana (Banco de la República o Superintendencia Financiera)
   - El valor de mora = `capital × tasaMoraVigente × diasMora / 365`
   - La tasa debe cachearse en Redis con TTL de 24h para no sobrecargar la API externa

4. **Soft delete en entidades:**
   - Usuarios, clientes y acuerdos usan soft delete (`deletedAt`)
   - Los queries de Prisma deben filtrar `deletedAt: null` por defecto via middleware global

5. **Validación compartida:**
   - Todos los schemas Zod deben vivir en `packages/validators`
   - El frontend usa los mismos schemas para validación de formularios (react-hook-form + zod resolver)
   - El backend usa los mismos schemas en los endpoints

6. **Paginación por cursor:**
   - Todos los listados usan paginación por cursor (no por offset) para eficiencia
   - Respuesta estándar: `{ data: [], nextCursor: string | null, total: number }`

---

## 🛠️ Patrones y Estándares de Código

### Manejo de errores estandarizado
```typescript
// Respuesta de error estándar en API
type ApiError = {
  success: false;
  error: {
    code: string;      // ej: "UNAUTHORIZED", "NOT_FOUND", "VALIDATION_ERROR"
    message: string;
    details?: unknown;
  };
};

type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: {
    nextCursor?: string;
    total?: number;
  };
};
```

### Estructura de un endpoint Bun
```typescript
// apps/api/src/routes/acuerdos.ts
import { Elysia, t } from 'elysia'; // o el router de Bun que uses
import { createAcuerdoSchema } from '@emiteos/validators';

export const acuerdosRoute = new Elysia({ prefix: '/acuerdos' })
  .post('/', async ({ body, user }) => {
    // validar con zod, crear en DB, registrar en AuditLog
  }, { body: createAcuerdoSchema });
```

### Componentes Frontend
- Usar shadcn/ui como base de todos los componentes UI
- Formularios con `react-hook-form` + `@hookform/resolvers/zod`
- Data fetching con Server Components de Next.js donde sea posible
- Client Components solo cuando se necesita interactividad
- Usar `nuqs` para estado en URL (filtros, paginación)

### Jobs con BullMQ
```typescript
// Ejemplo: job para alertas de compromisos próximos a vencer
export const compromisoAlertaJob = new Worker('compromisos-alerta', async (job) => {
  const { compromisoId } = job.data;
  // enviar email de alerta
}, { connection: redisConnection });
```

---

## 🧪 Testing

- Tests unitarios para lógica de cálculo de mora y KPIs
- Tests de integración para endpoints críticos (auth, acuerdos, compromisos)
- Usar `bun test` como runner
- Fixtures de base de datos con Prisma para tests

---

## 🐳 Docker Compose (servicios requeridos)

```yaml
services:
  postgres:    # PostgreSQL 16
  redis:       # Redis 7
  minio:       # MinIO para S3 local
  api:         # Bun HTTP Server
  web:         # Next.js 16
```

---

## ✅ Criterios de Completitud

El aplicativo se considera completo cuando:

1. Todos los módulos tienen vista funcional y CRUD completo
2. El control de acceso por roles funciona correctamente en frontend y backend
3. El cálculo de liquidación de mora usa la tasa real de la API colombiana
4. Los indicadores de KPI se calculan y visualizan correctamente
5. La trazabilidad (AuditLog) es inmutable y cubre todas las entidades sensibles
6. Los compromisos de pago envían alertas automáticas por email
7. Los tests automáticos pasan en CI
8. El proyecto levanta completamente con `docker compose up`

---

## 📌 Instrucciones para el Agente

Cuando desarrolles cualquier funcionalidad:

1. **Empieza siempre por el schema de Prisma** antes de cualquier código
2. **Crea primero el Zod schema** en `packages/validators` antes del endpoint o formulario
3. **Registra en AuditLog** cualquier mutación sobre entidades sensibles
4. **Usa soft delete** en lugar de DELETE real en entidades de negocio
5. **Cachea en Redis** cualquier dato externo (ej: tasa de mora)
6. **Tipado estricto** en todo el código TypeScript, sin `any`
7. **Manejo de errores** con el formato estándar definido arriba
8. **Paginación por cursor** en todos los listados
9. Antes de crear un componente UI, verifica si shadcn/ui ya lo tiene
10. Cada endpoint debe validar: autenticación, autorización por rol, y datos con Zod