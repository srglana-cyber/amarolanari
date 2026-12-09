import Link from 'next/link';
import { Layers, Compass, BookOpen, Cpu, Database } from 'lucide-react';
import { CAMADAS_GEOGRAFICAS, CARTOGRAPHIC_METADATA } from '@/lib/geospatial/constants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function SobrePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
          <Compass className="h-3.5 w-3.5" />
          Ciência Cidadã • Geocolaboração • Educação Ambiental
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Sobre o Observatório Comunitário de Amaro Lanari
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          O Observatório Comunitário de Riscos Socioambientais do Bairro Amaro Lanari
          (Coronel Fabriciano – MG) é uma plataforma WebGIS aberta voltada ao
          monitoramento ambiental colaborativo, à educação geográfica e à produção de
          informações territoriais participativas por moradores, estudantes, pesquisadores
          e agentes públicos.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-emerald-700" />
              Objetivos e Participação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600 leading-relaxed">
            <p>
              Permite registrar e consultar pontos de alagamento, enxurradas, acúmulo de
              lama e sedimentos, obstrução de dispositivos de drenagem, erosão do solo,
              movimentos de massa e alterações no uso e ocupação da terra.
            </p>
            <p>
              Todos os envios públicos passam por triagem técnica e validação antes da
              publicação definitiva, garantindo qualidade cartográfica sem exposição de
              dados pessoais.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-sky-700" />
              Referencial Cartográfico Verificado
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <ul className="space-y-1.5">
              <li>
                <strong>Município:</strong> {CARTOGRAPHIC_METADATA.municipio} –{' '}
                {CARTOGRAPHIC_METADATA.uf} (IBGE {CARTOGRAPHIC_METADATA.codigoMunicipioIBGE})
              </li>
              <li>
                <strong>Bairro:</strong> {CARTOGRAPHIC_METADATA.bairro} (IBGE{' '}
                {CARTOGRAPHIC_METADATA.codigoBairroIBGE})
              </li>
              <li>
                <strong>Datum de origem:</strong> {CARTOGRAPHIC_METADATA.datumOrigem}
              </li>
              <li>
                <strong>Armazenamento PostGIS:</strong> SRID{' '}
                {CARTOGRAPHIC_METADATA.sridArmazenamento} (WGS 84)
              </li>
              <li>
                <strong>Mapas-base:</strong> OpenStreetMap e imagem de satélite para
                apoio visual.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Arquitetura para Geoprocessamento Futuro */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-emerald-700" />
            Arquitetura Preparada para Geoprocessamento
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-600">
          <p>
            A estrutura de camadas e o banco espacial PostGIS foram projetados para
            integrar futuras análises hidrológicas e geomorfológicas — incluindo{' '}
            <strong>
              Modelo Digital de Elevação (MDE), declividade, direção e acumulação de
              fluxo, áreas de contribuição do escoamento superficial e identificação de
              áreas potencialmente produtoras de sedimentos
            </strong>
            . Em conformidade com o rigor científico, nenhum resultado analítico é
            exibido sem dados empíricos e metodologia validados.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {CAMADAS_GEOGRAFICAS.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-slate-900">{c.nome}</strong>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      c.disponivel
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {c.disponivel ? 'Ativa (GeoJSON)' : 'Planejada'}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{c.descricao}</p>
                <p className="mt-1 text-[11px] text-slate-500">Fonte: {c.fonte}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Conexão Supabase */}
      <Card id="configuracao">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-sky-700" />
            Persistência Espacial (PostgreSQL + PostGIS)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-600">
          <p>
            Para sair do Modo Demonstração e gravar ocorrências reais, execute a migração{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              supabase/migrations/001_init_observatorio.sql
            </code>{' '}
            no projeto Supabase e defina{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{' '}
            e{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{' '}
            no arquivo{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env.local</code>{' '}
            (ou nas variáveis de ambiente da Vercel).
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Button asChild>
              <Link href="/mapa">Ir para o Mapa Colaborativo</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/privacidade">Política de Privacidade e LGPD</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
