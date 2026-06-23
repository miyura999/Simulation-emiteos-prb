'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Loader2 } from 'lucide-react';

interface KPI {
  id: string;
  periodo: string;
  metaCarteraRecuperada: number;
  carteraRecuperadaReal: number;
  porcentajeCumplimiento: number;
  asesor: { user: { name: string } };
}

export default function KPIsPage() {
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchKpis();
  }, []);

  const fetchKpis = async () => {
    try {
      const response = await api.get<{ data: KPI[] }>('/kpis', { params: { limit: 50 } });
      if (response.success && response.data?.data) {
        setKpis(response.data.data);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">KPIs</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo KPI
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Listado de KPIs ({kpis.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : kpis.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">
              No hay KPIs registrados
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4">Asesor</th>
                    <th className="text-left py-3 px-4">Período</th>
                    <th className="text-left py-3 px-4">Meta</th>
                    <th className="text-left py-3 px-4">Recuperado</th>
                    <th className="text-left py-3 px-4">% Cumplimiento</th>
                  </tr>
                </thead>
                <tbody>
                  {kpis.map((kpi) => (
                    <tr key={kpi.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">{kpi.asesor.user.name}</td>
                      <td className="py-3 px-4">{kpi.periodo}</td>
                      <td className="py-3 px-4">
                        ${Number(kpi.metaCarteraRecuperada).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        ${Number(kpi.carteraRecuperadaReal).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          kpi.porcentajeCumplimiento >= 100
                            ? 'bg-green-100 text-green-700'
                            : kpi.porcentajeCumplimiento >= 80
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {Number(kpi.porcentajeCumplimiento).toFixed(1)}%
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
