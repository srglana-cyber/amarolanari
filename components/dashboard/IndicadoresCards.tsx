import {
  Activity,
  Droplets,
  Layers,
  Wrench,
  CalendarClock,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { IndicadoresObservatorio } from '@/types/ocorrencia';

export function IndicadoresCards({
  indicadores,
}: {
  indicadores: IndicadoresObservatorio;
}) {
  const cards = [
    {
      label: 'Total de ocorrências registradas',
      value: indicadores.totalRegistros,
      icon: Activity,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Ocorrências de alagamento',
      value: indicadores.alagamentos,
      icon: Droplets,
      accent: 'text-blue-700 bg-blue-50 border-blue-200',
    },
    {
      label: 'Ocorrências de acúmulo de lama',
      value: indicadores.acumuloLama,
      icon: Layers,
      accent: 'text-amber-800 bg-amber-50 border-amber-200',
    },
    {
      label: 'Problemas relacionados à drenagem',
      value: indicadores.problemasDrenagem,
      icon: Wrench,
      accent: 'text-orange-700 bg-orange-50 border-orange-200',
    },
    {
      label: 'Registros nos últimos 30 dias',
      value: indicadores.ultimos30Dias,
      icon: CalendarClock,
      accent: 'text-sky-700 bg-sky-50 border-sky-200',
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">
          Indicadores calculados dinamicamente sobre registros validados
        </p>
        {indicadores.modoDemonstracao && (
          <Badge variant="demo">DADOS DE DEMONSTRAÇÃO</Badge>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="border-slate-200 bg-white">
              <CardContent className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                    {item.value}
                  </span>
                </div>
                <p className="mt-3 text-xs font-medium leading-snug text-slate-600">
                  {item.label}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
