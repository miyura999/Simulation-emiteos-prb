'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

interface Compromiso {
  id: string;
  fechaCompromiso: string;
  valorComprometido: number;
  estado: string;
  acuerdo: { id: string };
}

export default function CompromisosPage() {
  const [compromisos, setCompromisos] = useState<Compromiso[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCompromisos();
  }, []);

  const fetchCompromisos = async () => {
    try {
      const response = await api.get<{ data: Compromiso[] }>('/compromisos', { params: { limit: 50 } });
      if (response.success && response.data?.data) {
        setCompromisos(response.data.data);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Compromisos de Pago</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Listado de Compromisos ({compromisos.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : compromisos.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">
              No hay compromisos registrados
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4">Fecha Compromiso</th>
                    <th className="text-left py-3 px-4">Valor Comprometido</th>
                    <th className="text-left py-3 px-4">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {compromisos.map((compromiso) => (
                    <tr key={compromiso.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">
                        {new Date(compromiso.fechaCompromiso).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        ${Number(compromiso.valorComprometido).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          compromiso.estado === 'CUMPLIDO'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {compromiso.estado}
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
