import 'dotenv/config';
import { prisma, UserRole, Turno, ClienteEstado, CarteraEstado } from './index.js';
import bcrypt from 'bcrypt';

async function seed() {
  // Create admin user
  const admin = await prisma.user.create({
    data: {
      email: 'admin@emiteos.com',
      username: 'admin',
      passwordHash: await bcrypt.hash('admin123', 10),
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  // Create supervisor user
  const supervisor = await prisma.user.create({
    data: {
      email: 'supervisor@emiteos.com',
      username: 'supervisor',
      passwordHash: await bcrypt.hash('supervisor123', 10),
      role: UserRole.SUPERVISOR,
      isActive: true,
    },
  });

  // Create asesor user
  const asesorUser = await prisma.user.create({
    data: {
      email: 'asesor@emiteos.com',
      username: 'asesor',
      passwordHash: await bcrypt.hash('asesor123', 10),
      role: UserRole.ASESOR,
      isActive: true,
    },
  });

  // Create asesor profile
  const asesor = await prisma.asesor.create({
    data: {
      userId: asesorUser.id,
      turno: Turno.MANANA,
      zonaAsignada: 'Zona 1',
    },
  });

  // Create cliente corporativo
  const cliente = await prisma.clienteCorporativo.create({
    data: {
      razonSocial: 'Empresa de Prueba S.A.',
      nit: '900123456-1',
      contactoPrincipal: 'Juan Pérez',
      telefono: '555-1234',
      email: 'juan.perez@empresa.com',
      direccion: 'Calle 123 #45-67',
      ciudad: 'Bogotá',
      estado: ClienteEstado.ACTIVO,
    },
  });

  // Create cartera
  const cartera = await prisma.cartera.create({
    data: {
      clienteId: cliente.id,
      obligacionId: 'OBL-001',
      valorCapital: 1000000,
      valorMora: 50000,
      tasaMoraVigente: 0.12,
      fechaVencimiento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      estado: CarteraEstado.PENDIENTE,
    },
  });

  console.log('Seeding complete!');
  console.log('Admin user:', admin.email, 'password: admin123');
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
