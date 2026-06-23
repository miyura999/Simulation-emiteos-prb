// @ts-nocheck
// @ts-ignore - better-auth types
import { betterAuth } from 'better-auth';
import { prisma } from '@emiteos/db';
// @ts-ignore - better-auth types
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { sendEmail, VerificationEmail, ResetPasswordEmail } from '@emiteos/email';

interface EmailParams {
  user: { id: string; name: string | null; email: string };
  url: string;
  token: string;
}

export const auth = betterAuth({
  database: prismaAdapter(prisma),
  emailAndPassword: {
    enabled: true,
    async sendResetPassword({ user, url, token }: EmailParams) {
      try {
        await sendEmail(
          user.email,
          'Recuperar contraseña - EMITEOS',
          ResetPasswordEmail({ userName: user.name || user.email, url })
        );
        console.log(`Reset password email sent to ${user.email}`);
      } catch (error) {
        console.error('Error sending reset password email:', error);
      }
    },
    async sendVerificationEmail({ user, url, token }: EmailParams) {
      try {
        await sendEmail(
          user.email,
          'Verifica tu email - EMITEOS',
          VerificationEmail({ userName: user.name || user.email, url })
        );
        console.log(`Verification email sent to ${user.email}`);
      } catch (error) {
        console.error('Error sending verification email:', error);
      }
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 días
    updateAge: 60 * 60 * 24, // 1 día
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutos
    },
  },
  trustedOrigins: [
    'http://localhost:3000',
    'http://localhost:3001',
    process.env.FRONTEND_URL || 'http://localhost:3000',
  ],
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'ASESOR',
      },
      isActive: {
        type: 'boolean',
        defaultValue: true,
      },
    },
  },
});
