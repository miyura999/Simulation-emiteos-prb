# 🏢 EMITEOS - Sistema de Gestión de Cobranzas

## Descripción

EMITEOS es un sistema de gestión empresarial interno diseñado para centralizar y controlar la información operativa de una empresa de cobranzas o gestión de cartera. Reemplaza el uso de CRM externos y múltiples archivos de Excel con una plataforma integrada y eficiente.

## 🏗️ Stack Tecnológico

### Backend
- **Runtime:** Bun
- **Framework:** Elysia HTTP Server
- **Base de datos:** PostgreSQL
- **ORM:** Prisma
- **Autenticación:** better-auth
- **Colas de trabajo:** BullMQ + Redis
- **Email:** Nodemailer + React Email

### Frontend
- **Framework:** Next.js 16 + React 19
- **Estilos:** Tailwind CSS + shadcn/ui + Radix UI
- **Validación:** Zod + react-hook-form
- **HTTP Client:** Fetch API

### DevOps
- **Contenedores:** Docker + Docker Compose
- **Lenguaje:** TypeScript (estricto)

## 📦 Estructura del Proyecto

```
emiteos/
├── apps/
│   ├── api/          # Bun HTTP Server (Puerto 3001)
│   └── web/          # Next.js 16 (Puerto 3000)
├── packages/
│   ├── db/           # Prisma + PostgreSQL
│   ├── validators/   # Zod schemas
│   ├── email/        # React Email templates
│   └── storage/      # S3-compatible abstraction
├── docker-compose.yml
├── .env.example
└── package.json
```

## 🚀 Quick Start

### Prerequisitos
- Bun >= 1.1.0 (https://bun.sh)
- Docker + Docker Compose
- Node.js 20+ (opcional, para desarrollo local)

### 1. Configuración Inicial

```bash
# Clonar repositorio
git clone <repo-url>
cd emiteos

# Copiar archivo de entorno
cp .env.example .env

# Instalar dependencias
bun install
```

### 2. Iniciar con Docker Compose

```bash
# Levantarservicios (PostgreSQL, Redis, MinIO, API, Web)
bun run docker:up

# Ver logs
bun run docker:logs

# Ejecutar migraciones y seed
bun run db:push
bun run db:seed

# Abrir en navegador
# Frontend: http://localhost:3000
# API: http://localhost:3001
# MinIO Console: http://localhost:9001
```

### 3. Credenciales por Defecto

```
Email:    admin@emiteos.com
Password: admin123
Rol:      ADMIN
```

## 📝 Comandos Disponibles

### Desarrollo

```bash
# Iniciar API y Web en paralelo
bun run dev

# Iniciar solo API
bun run start:api

# Iniciar solo Frontend
bun run start:web

# Ver Base de datos con Prisma Studio
bun run db:studio
```

### Base de Datos

```bash
# Push cambios del schema
bun run db:push

# Ejecutar seed (datos iniciales)
bun run db:seed

# Resetear BD (¡PELIGRO! Borra todo)
bun run db:reset
```

### Docker

```bash
# Levantar servicios en background
bun run docker:up

# Bajar servicios
bun run docker:down

# Ver logs en tiempo real
bun run docker:logs

# Rebuild de imágenes
bun run docker:build
```

## 🔐 Configuración del Entorno

Ver `.env.example` para todas las variables disponibles:

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/emiteos

# Redis
REDIS_URL=redis://localhost:6379

# S3/MinIO
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## 📚 Documentación de API

Todos los endpoints siguen este formato de respuesta:

### Response Success
```json
{
  "success": true,
  "data": { /* payload */ },
  "meta": {
    "nextCursor": "id-del-siguiente",
    "total": 42
  }
}
```

### Response Error
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found",
    "details": {}
  }
}
```

### Endpoints Principales

#### Autenticación
- `POST /auth/sign-in/email` - Login
- `POST /auth/sign-up/email` - Registro
- `POST /auth/sign-out` - Logout
- `GET /auth/session` - Obtener sesión actual

#### Usuarios
- `GET /users` - Listar usuarios (requiere ADMIN)
- `POST /users` - Crear usuario (requiere ADMIN)
- `PATCH /users/:id` - Actualizar usuario (requiere ADMIN)
- `DELETE /users/:id` - Eliminar usuario (soft delete)

#### Asesores
- `GET /asesores` - Listar asesores
- `POST /asesores` - Crear asesor (requiere ADMIN/SUPERVISOR)
- `PATCH /asesores/:id` - Actualizar asesor
- `GET /asesores/:id/kpi-summary` - Resumen de KPIs del asesor

#### Clientes Corporativos
- `GET /clientes` - Listar clientes
- `POST /clientes` - Crear cliente (requiere ADMIN/SUPERVISOR)
- `PATCH /clientes/:id` - Actualizar cliente

#### Carteras
- `GET /carteras` - Listar carteras
- `POST /carteras` - Crear cartera (requiere ADMIN/SUPERVISOR)
- `GET /carteras/:id/mora` - Calcular mora de cartera

#### Acuerdos de Pago
- `GET /acuerdos` - Listar acuerdos
- `POST /acuerdos` - Crear acuerdo
- `PATCH /acuerdos/:id` - Actualizar acuerdo

#### Compromisos de Pago
- `GET /compromisos` - Listar compromisos
- `POST /compromisos/:id/pago` - Registrar pago
- `PATCH /compromisos/:id/reprogramar` - Reprogramar compromiso

#### KPIs
- `GET /kpis` - Listar KPIs
- `POST /kpis` - Crear KPI
- `GET /kpis/ranking` - Ranking de asesores por período

## 🔒 Control de Acceso

Roles disponibles:
- **ADMIN:** Acceso total, gestión de usuarios, configuración
- **SUPERVISOR:** Acceso a reportes, edición de acuerdos y compromisos
- **ASESOR:** Acceso a su cartera asignada, sus acuerdos y compromisos

## 🗄️ Características Clave

### ✅ Trazabilidad Inmutable
Cada acción (CREATE, UPDATE, DELETE) se registra en `AuditLog` con:
- Usuario que realizó la acción
- Hora exacta
- IP del cliente
- Valores anteriores y nuevos
- No se puede modificar ni eliminar

### ✅ Soft Delete
Entidades sensibles (Usuario, Cliente, Acuerdo) se marcan como eliminadas pero no se borran:
- Mantiene integridad referencial
- Permite auditoría completa
- Filtrado automático en queries

### ✅ Cálculo Automático de Mora
- Fórmula: `mora = capital × tasa × días / 365`
- Tasa cacheada en Redis (TTL 24h)
- Integración con API colombiana de Banco de la República

### ✅ Generación Automática de Compromisos
Al crear un Acuerdo, el sistema automáticamente:
- Calcula el valor de cada cuota
- Genera compromisos mensuales
- Registra en AuditLog

### ✅ Alertas de Vencimiento
Mediante BullMQ:
- Jobs diarios que detectan compromisos próximos a vencer
- Envío automático de emails a asesores
- Notificaciones 3 días antes del vencimiento

## 🧪 Testing

```bash
# Ejecutar tests
bun test

# Con cobertura
bun test --coverage
```

## 📊 Monitoreo y Logs

```bash
# Ver logs de contenedores
docker-compose logs -f api
docker-compose logs -f web
docker-compose logs -f postgres

# Acceder a PostgreSQL
psql postgresql://emiteos:emiteos@localhost:5432/emiteos

# Acceder a Redis
redis-cli -h localhost
```

## 🚢 Deployment

### Producción con Docker

```bash
# Build de imágenes
docker-compose -f docker-compose.prod.yml build

# Levantarproducción
docker-compose -f docker-compose.prod.yml up -d

# Ver logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Variables de Producción
```env
NODE_ENV=production
AUTH_SECRET=<usar-valor-criptograficamente-seguro>
NEXT_PUBLIC_API_URL=https://api.emiteos.com
FRONTEND_URL=https://emiteos.com
```

## 🤝 Contribuir

1. Crear rama desde `main`
2. Hacer cambios
3. Commit con mensajes descriptivos
4. Push y crear Pull Request

## 📄 Licencia

Propietario - EMITEOS © 2026

## 📞 Soporte

Para issues o preguntas, contactar al equipo de desarrollo.

---

**Última actualización:** Junio 23, 2026
