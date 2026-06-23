'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Loader2 } from 'lucide-react';

interface Cartera {
  id: string;
  obligacionId: string;
  valorCapital: number;
  valorMora: number;
  estado: string;
  cliente: { razonSocial: string };
}

export default function CarterasPage() {
  const [carteras, setCarteras] = useState<Cartera[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCarteras();
  }, []);

  const fetchCarteras = async () => {
    try {
      const response = await api.get<{ data: Cartera[] }>('/carteras', { params: { limit: 50 } });
      if (response.success && response.data?.data) {
        setCarteras(response.data.data);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Carteras</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Nueva Cartera
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Listado de Carteras ({carteras.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : carteras.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">
              No hay carteras registradas
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4">Cliente</th>
                    <th className="text-left py-3 px-4">Obligación</th>
                    <th className="text-left py-3 px-4">Capital</th>
                    <th className="text-left py-3 px-4">Mora</th>
                    <th className="text-left py-3 px-4">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {carteras.map((cartera) => (
                    <tr key={cartera.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">{cartera.cliente.razonSocial}</td>
                      <td className="py-3 px-4">{cartera.obligacionId}</td>
                      <td className="py-3 px-4">${Number(cartera.valorCapital).toLocaleString()}</td>
                      <td className="py-3 px-4">${Number(cartera.valorMora).toLocaleString()}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                          {cartera.estado}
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
