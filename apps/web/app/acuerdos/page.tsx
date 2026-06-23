'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Loader2 } from 'lucide-react';

interface Acuerdo {
  id: string;
  numeroCuotas: number;
  valorAcordado: number;
  estado: string;
  cartera: { cliente: { razonSocial: string } };
  asesor: { user: { name: string } };
}

export default function AcuerdosPage() {
  const [acuerdos, setAcuerdos] = useState<Acuerdo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAcuerdos();
  }, []);

  const fetchAcuerdos = async () => {
    try {
      const response = await api.get<{ data: Acuerdo[] }>('/acuerdos', { params: { limit: 50 } });
      if (response.success && response.data?.data) {
        setAcuerdos(response.data.data);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Acuerdos de Pago</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Acuerdo
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Listado de Acuerdos ({acuerdos.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : acuerdos.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">
              No hay acuerdos registrados
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4">Cliente</th>
                    <th className="text-left py-3 px-4">Asesor</th>
                    <th className="text-left py-3 px-4">Valor Acordado</th>
                    <th className="text-left py-3 px-4">Cuotas</th>
                    <th className="text-left py-3 px-4">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {acuerdos.map((acuerdo) => (
                    <tr key={acuerdo.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">{acuerdo.cartera.cliente.razonSocial}</td>
                      <td className="py-3 px-4">{acuerdo.asesor.user.name}</td>
                      <td className="py-3 px-4">${Number(acuerdo.valorAcordado).toLocaleString()}</td>
                      <td className="py-3 px-4">{acuerdo.numeroCuotas}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                          {acuerdo.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
