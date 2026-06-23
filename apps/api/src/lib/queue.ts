import { Queue, Worker } from 'bullmq';
import { prisma } from '@emiteos/db';

// Cola para alertas de vencimiento
const alertQueue = new Queue('compromise-alerts', {
  connection: {
    host: 'localhost',
    port: 6379,
  },
});

// Worker para procesar las alertas
const alertWorker = new Worker('compromise-alerts', async (job) => {
  console.log(`Processing job ${job.id}`);
  // Aquí iría la lógica para enviar alertas (email, notificaciones, etc.)
  console.log('Alert sent for:', job.data);
}, {
  connection: {
    host: 'localhost',
    port: 6379,
  },
});

// Función para agregar un job a la cola
export const addCompromiseAlertJob = async (compromiseId: string) => {
  await alertQueue.add('send-alert', { compromiseId });
};

// Función para agendar alertas diarias
export const scheduleDailyAlerts = async () => {
  // Obtener compromisos próximos a vencer (ej: 3 días antes)
  const threeDaysFromNow = new Date();
  threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

  const compromisos = await prisma.compromisoDePago.findMany({
    where: {
      fechaCompromiso: {
        lte: threeDaysFromNow,
      },
      estado: 'PENDIENTE',
    },
    include: { acuerdo: { include: { asesor: { include: { user: true } } } } },
  });

  // Agregar jobs para cada compromiso
  for (const compromiso of compromisos) {
    await addCompromiseAlertJob(compromiso.id);
  }
};
