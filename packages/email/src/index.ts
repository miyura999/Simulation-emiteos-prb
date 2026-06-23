import { createTransport } from 'nodemailer';
import { render } from '@react-email/render';
import React from 'react';

const transporter = createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export async function sendEmail(to: string, subject: string, reactComponent: React.ReactNode) {
  const html = await render(reactComponent as React.ReactElement);
  return transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
}

// Email templates
export interface EmailProps {
  userName?: string;
  url?: string;
  token?: string;
  recipientEmail?: string;
  asesorName?: string;
  compromiseDate?: string;
  amount?: string;
}

// Verification Email Template
export function VerificationEmail({ userName, url }: EmailProps) {
  return React.createElement('div', {
    style: {
      fontFamily: 'Arial, sans-serif',
      maxWidth: '600px',
      margin: '0 auto',
      padding: '20px',
    }
  }, 
    React.createElement('h2', {}, `¡Bienvenido ${userName || 'Usuario'}!`),
    React.createElement('p', {}, 'Por favor verifica tu correo haciendo clic en el siguiente enlace:'),
    React.createElement('a', {
      href: url,
      style: {
        display: 'inline-block',
        backgroundColor: '#007bff',
        color: 'white',
        padding: '10px 20px',
        textDecoration: 'none',
        borderRadius: '5px',
        marginTop: '10px',
      }
    }, 'Verificar Email'),
    React.createElement('p', { style: { marginTop: '20px', fontSize: '12px', color: '#666' } }, 
      'Si no solicitaste este enlace, ignora este correo.'
    )
  );
}

// Reset Password Email Template
export function ResetPasswordEmail({ userName, url }: EmailProps) {
  return React.createElement('div', {
    style: {
      fontFamily: 'Arial, sans-serif',
      maxWidth: '600px',
      margin: '0 auto',
      padding: '20px',
    }
  }, 
    React.createElement('h2', {}, `Recuperar contraseña`),
    React.createElement('p', {}, `Hola ${userName || 'Usuario'},`),
    React.createElement('p', {}, 'Recibimos una solicitud para recuperar tu contraseña. Haz clic en el enlace abajo para crear una nueva:'),
    React.createElement('a', {
      href: url,
      style: {
        display: 'inline-block',
        backgroundColor: '#28a745',
        color: 'white',
        padding: '10px 20px',
        textDecoration: 'none',
        borderRadius: '5px',
        marginTop: '10px',
      }
    }, 'Recuperar Contraseña'),
    React.createElement('p', { style: { marginTop: '20px', fontSize: '12px', color: '#666' } }, 
      'Este enlace expira en 24 horas. Si no solicitaste esto, ignora este correo.'
    )
  );
}

// Compromise Alert Email Template
export function CompromiseAlertEmail({ asesorName, compromiseDate, amount }: EmailProps) {
  return React.createElement('div', {
    style: {
      fontFamily: 'Arial, sans-serif',
      maxWidth: '600px',
      margin: '0 auto',
      padding: '20px',
    }
  },
    React.createElement('h2', { style: { color: '#e74c3c' } }, '⚠️ Alerta de Vencimiento'),
    React.createElement('p', {}, `Hola ${asesorName || 'Asesor'},`),
    React.createElement('p', {}, 'Tienes un compromiso de pago próximo a vencer:'),
    React.createElement('div', {
      style: {
        backgroundColor: '#f8f9fa',
        padding: '15px',
        borderRadius: '5px',
        margin: '15px 0',
        borderLeft: '4px solid #e74c3c',
      }
    },
      React.createElement('p', {}, `📅 Fecha: ${compromiseDate}`),
      React.createElement('p', {}, `💰 Monto: $${amount}`)
    ),
    React.createElement('p', {}, 'Por favor, asegúrate de seguimiento adecuado.'),
    React.createElement('p', { style: { marginTop: '20px', fontSize: '12px', color: '#666' } }, 
      'Este es un correo automático del sistema EMITEOS.'
    )
  );
}

// Generic HTML Email Template
export function GenericEmail({ title, content }: { title?: string; content?: string }) {
  return React.createElement('div', {
    style: {
      fontFamily: 'Arial, sans-serif',
      maxWidth: '600px',
      margin: '0 auto',
      padding: '20px',
    }
  },
    React.createElement('h2', {}, title || 'Notificación'),
    React.createElement('p', {}, content || 'No hay contenido disponible.'),
    React.createElement('p', { style: { marginTop: '20px', fontSize: '12px', color: '#666' } }, 
      'EMITEOS - Sistema de Gestión de Cobranzas'
    )
  );
}
