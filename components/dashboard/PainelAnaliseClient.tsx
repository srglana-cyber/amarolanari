'use client';

import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
  Cell,
} from 'recharts';
import { Download, Info, Filter } from 'lucide-react';
import { CATEGORIAS_LIST, CATEGORIAS_MAP, GRAVIDADE_MAP } from '@/lib/constants';
import { filterOcorrencias } from '@/lib/geospatial/spatial';
import {
  ocorrenciasToCSV,
  ocorrenciasToGeoJSON,
  ocorrenciasToKML,
  triggerDownload,
} from '@/lib/geospatial/export';
import { getPeriodoDoDia } from '@/lib/utils';
import type { CategoriaOcorrencia, OcorrenciaAmbiental } from '@/types/ocorrencia';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function PainelAnaliseClient({
  ocorrencias,
  modoDemonstracao,
}: {
  ocorrencias: OcorrenciaAmbiental[];
  modoDemonstracao: boolean;
}) {
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<
    CategoriaOcorrencia | ''
  >('');

  const filtradas = useMemo(() => {
    return filterOcorrencias(ocorrencias, {
      dataInicio: dataInicio || undefined,
      dataFim: dataFim || undefined,
      categorias: categoriaSelecionada ? [categoriaSelecionada] : undefined,
    });
  }, [ocorrencias, dataInicio, dataFim, categoriaSelecionada]);

  // 1. Ocorrências por categoria
  const dadosPorCategoria = useMemo(() => {
    const counts = new Map<CategoriaOcorrencia, number>();
    for (const o of filtradas) {
      counts.set(o.categoria, (counts.get(o.categoria) ?? 0) + 1);
    }
    return CATEGORIAS_LIST.map((c) => ({
      nome: c.shortLabel,
      total: counts.get(c.id) ?? 0,
      color: c.color,
    })).filter((d) => d.total > 0);
  }, [filtradas]);

  // 2. Evolução temporal (por data) e 6. Alagamento vs Lama
  const evolucaoTemporal = useMemo(() => {
    const byDate = new Map<
      string,
      { data: string; total: number; alagamentoEnxurrada: number; lama: number }
    >();
    const sorted = [...filtradas].sort((a, b) =>
      a.data_ocorrencia.localeCompare(b.data_ocorrencia)
    );
    for (const o of sorted) {
      const key = o.data_ocorrencia;
      const cur = byDate.get(key) ?? {
        data: key,
        total: 0,
        alagamentoEnxurrada: 0,
        lama: 0,
      };
      cur.total += 1;
      if (o.categoria === 'alagamento' || o.categoria === 'enxurrada') {
        cur.alagamentoEnxurrada += 1;
      }
      if (o.categoria === 'acumulo_lama') {
        cur.lama += 1;
      }
      byDate.set(key, cur);
    }
    return Array.from(byDate.values());
  }, [filtradas]);

  // 3. Ocorrências por mês
  const dadosPorMes = useMemo(() => {
    const byMonth = new Map<string, number>();
    for (const o of filtradas) {
      const ym = o.data_ocorrencia.slice(0, 7);
      byMonth.set(ym, (byMonth.get(ym) ?? 0) + 1);
    }
    return Array.from(byMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([mes, total]) => ({ mes, total }));
  }, [filtradas]);

  // 4. Ocorrências por período do dia
  const dadosPorPeriodo = useMemo(() => {
    const ordem = [
      'Madrugada (00h–05h59)',
      'Manhã (06h–11h59)',
      'Tarde (12h–17h59)',
      'Noite (18h–23h59)',
      'Não informado',
    ];
    const counts = new Map<string, number>();
    for (const o of filtradas) {
      const p = getPeriodoDoDia(o.horario_ocorrencia);
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    return ordem
      .map((periodo) => ({
        periodo: periodo.split(' ')[0],
        periodoCompleto: periodo,
        total: counts.get(periodo) ?? 0,
      }))
      .filter((d) => d.total > 0);
  }, [filtradas]);

  // 5. Distribuição por gravidade
  const dadosPorGravidade = useMemo(() => {
    const keys = ['baixa', 'media', 'alta', 'critica'] as const;
    const counts = new Map<string, number>();
    for (const o of filtradas) {
      const g = o.gravidade ?? 'nao_informada';
      counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    const items = keys.map((k) => ({
      nome: GRAVIDADE_MAP[k].label,
      total: counts.get(k) ?? 0,
      color: GRAVIDADE_MAP[k].color,
    }));
    const naoInf = counts.get('nao_informada') ?? 0;
    if (naoInf > 0) {
      items.push({ nome: 'Não informada', total: naoInf, color: '#94A3B8' });
    }
    return items.filter((d) => d.total > 0);
  }, [filtradas]);

  const handleExport = (formato: 'geojson' | 'csv' | 'kml') => {
    const base = `painel-amaro-lanari-${new Date().toISOString().slice(0, 10)}`;
    if (formato === 'geojson') {
      triggerDownload(
        JSON.stringify(ocorrenciasToGeoJSON(filtradas), null, 2),
        `${base}.geojson`,
        'application/geo+json;charset=utf-8'
      );
    } else if (formato === 'csv') {
      triggerDownload(ocorrenciasToCSV(filtradas), `${base}.csv`, 'text/csv;charset=utf-8');
    } else {
      triggerDownload(
        ocorrenciasToKML(filtradas),
        `${base}.kml`,
        'application/vnd.google-earth.kml+xml;charset=utf-8'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Nota metodológica obrigatória */}
      <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-950 sm:text-sm">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
          <div className="space-y-1">
            <p className="font-semibold">
              Nota Metodológica: Quantidade de Registros × Eventos Independentes
            </p>
            <p className="text-xs leading-relaxed text-sky-900">
              Os gráficos abaixo contabilizam a{' '}
              <strong>quantidade de registros comunitários validados</strong>{' '}
              armazenados no observatório. Um mesmo episódio meteorológico ou evento
              hidrológico pode gerar múltiplos registros em pontos distintos do bairro;
              portanto, a contagem de registros não deve ser interpretada diretamente
              como número de eventos físicos independentes sem agrupamento espaço-temporal.
            </p>
          </div>
        </div>
      </div>

      {/* Filtros interativos e Exportação */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Data inicial
                </label>
                <input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Data final
                </label>
                <input
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Categoria
                </label>
                <select
                  value={categoriaSelecionada}
                  onChange={(e) =>
                    setCategoriaSelecionada(e.target.value as CategoriaOcorrencia | '')
                  }
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                >
                  <option value="">Todas as categorias</option>
                  {CATEGORIAS_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              {(dataInicio || dataFim || categoriaSelecionada) && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDataInicio('');
                    setDataFim('');
                    setCategoriaSelecionada('');
                  }}
                >
                  <Filter className="h-3.5 w-3.5" />
                  Limpar
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {modoDemonstracao && <Badge variant="demo">DEMONSTRAÇÃO</Badge>}
              <span className="text-xs text-slate-600">
                <strong>{filtradas.length}</strong> registros filtrados
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleExport('geojson')}
              >
                <Download className="h-3.5 w-3.5" />
                GeoJSON
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleExport('csv')}
              >
                CSV
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleExport('kml')}
              >
                KML
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {filtradas.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-slate-600">
            Nenhum registro validado corresponde aos filtros selecionados.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Gráfico 1: Ocorrências por categoria */}
          <Card>
            <CardHeader>
              <CardTitle>Registros por categoria</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosPorCategoria} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    dataKey="nome"
                    type="category"
                    width={130}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="total" name="Registros" radius={[0, 6, 6, 0]}>
                    {dadosPorCategoria.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico 2: Evolução temporal */}
          <Card>
            <CardHeader>
              <CardTitle>Evolução temporal dos registros</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolucaoTemporal}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="data" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="Total de registros"
                    stroke="#0F766E"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico 3: Ocorrências por mês */}
          <Card>
            <CardHeader>
              <CardTitle>Registros por mês (AAAA-MM)</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosPorMes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Registros" fill="#0284C7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico 4: Período do dia */}
          <Card>
            <CardHeader>
              <CardTitle>Registros por período do dia</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosPorPeriodo}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="periodo" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Registros" fill="#0F766E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico 5: Distribuição por gravidade */}
          <Card>
            <CardHeader>
              <CardTitle>Distribuição por gravidade percebida</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosPorGravidade}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="nome" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Registros" radius={[6, 6, 0, 0]}>
                    {dadosPorGravidade.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico 6: Evolução alagamento e lama */}
          <Card>
            <CardHeader>
              <CardTitle>Evolução dos registros de alagamento/enxurrada e lama</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolucaoTemporal}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="data" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="alagamentoEnxurrada"
                    name={CATEGORIAS_MAP.alagamento.shortLabel + ' / Enxurrada'}
                    stroke="#2563EB"
                    strokeWidth={2.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="lama"
                    name={CATEGORIAS_MAP.acumulo_lama.shortLabel}
                    stroke="#78350F"
                    strokeWidth={2.5}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
