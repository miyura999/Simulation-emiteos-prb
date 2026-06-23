'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Building2, CreditCard, TrendingUp } from 'lucide-react';

const stats = [
  { title: 'Total de Usuarios', value: '12', icon: Users },
  { title: 'Clientes', value: '45', icon: Building2 },
  { title: 'Carteras Activas', value: '120', icon: CreditCard },
  { title: 'Recuperación Mes', value: '$125,000', icon: TrendingUp },
];

export default function Home() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
