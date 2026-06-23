import type { Metadata } from 'next';
import './globals.css';
import { AppLayout } from '@/components/layout';
import { AuthProvider } from '@/lib/auth-context';

export const metadata: Metadata = {
  title: 'EMITEOS',
  description: 'Sistema de gestión de cobranzas',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>
        <AuthProvider>
          <AppLayout>
            {children}
          </AppLayout>
        </AuthProvider>
      </body>
    </html>
  );
}
