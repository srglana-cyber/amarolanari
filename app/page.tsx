import Link from 'next/link';
import {
  MapPin,
  Map as MapIcon,
  BarChart3,
  ArrowRight,
  Calendar,
  Camera,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import { fetchPublicOcorrencias, calcularIndicadores } from '@/lib/supabase/ocorrencias';
import { CATEGORIAS_MAP, GRAVIDADE_MAP, SITE_METADATA } from '@/lib/constants';
import { formatDateBR } from '@/lib/utils';
import { DemoBanner } from '@/components/layout/DemoBanner';
import { IndicadoresCards } from '@/components/dashboard/IndicadoresCards';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { ocorrencias, modoDemonstracao } = await fetchPublicOcorrencias();
  const indicadores = calcularIndicadores(ocorrencias, modoDemonstracao);
  const recentes = ocorrencias.slice(0, 6);

  return (
    <div>
      <DemoBanner visible={modoDemonstracao} />

      {/* Hero / Apresentação institucional */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-emerald-900 via-emerald-800 to-sky-900 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-950/50 px-3 py-1 text-xs font-medium text-emerald-200">
              <Compass className="h-3.5 w-3.5" />
              Ciência Cidadã e Geocolaboração — Coronel Fabriciano/MG
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Observatório Comunitário de Riscos Socioambientais
            </h1>
            <p className="text-lg font-medium text-emerald-100">
              Bairro Amaro Lanari • {SITE_METADATA.subtitle}
            </p>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-200">
              Plataforma participativa destinada a moradores, pesquisadores, estudantes e
              agentes públicos para registro georreferenciado, consulta espacial e
              acompanhamento de alagamentos, enxurradas, acúmulo de lama, obstruções de
              drenagem, processos erosivos e alterações no uso do solo.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                asChild
                size="lg"
                className="bg-white text-emerald-900 hover:bg-emerald-50 font-bold"
              >
                <Link href="/registrar">
                  <MapPin className="h-5 w-5" />
                  REGISTRAR OCORRÊNCIA
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-emerald-300/60 bg-emerald-950/30 text-white hover:bg-emerald-900/60"
              >
                <Link href="/mapa">
                  <MapIcon className="h-5 w-5" />
                  Explorar Mapa Colaborativo
                </Link>
              </Button>
            </div>
          </div>

          {/* Chamada de ação em destaque */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                Participação Cidadã
              </p>
              <p className="mt-2 text-lg font-semibold leading-snug text-white">
                &ldquo;Você presenciou um problema ambiental? Registre e colabore com o
                monitoramento do nosso bairro.&rdquo;
              </p>
              <ul className="mt-4 space-y-2 text-xs text-emerald-50">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  Sem coleta de dados pessoais (LGPD).
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-300" />
                  Marcação rápida no mapa, GPS ou por rua.
                </li>
                <li className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-emerald-300" />
                  Validação técnica antes da publicação pública.
                </li>
              </ul>
              <div className="mt-5">
                <Button
                  asChild
                  className="w-full bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-bold"
                >
                  <Link href="/registrar">
                    REGISTRAR OCORRÊNCIA
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Indicadores Gerais */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <IndicadoresCards indicadores={indicadores} />
      </section>

      {/* Seção: O que está acontecendo no nosso bairro? */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              O que está acontecendo no nosso bairro?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Registros recentes validados pela equipe do observatório em Amaro Lanari.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/painel">Ver Painel Ambiental</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/mapa">Ver todos no mapa</Link>
            </Button>
          </div>
        </div>

        {recentes.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-slate-600">
              Ainda não há ocorrências validadas cadastradas no banco de dados. Seja o
              primeiro a colaborar!
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {recentes.map((o) => {
              const cat = CATEGORIAS_MAP[o.categoria] ?? CATEGORIAS_MAP.outros;
              const grav = o.gravidade ? GRAVIDADE_MAP[o.gravidade] : null;
              const fotoUrl = o.fotografias?.[0]?.url;

              return (
                <Card
                  key={o.id}
                  className="flex flex-col overflow-hidden border-slate-200 bg-white transition-shadow hover:shadow-md"
                >
                  {fotoUrl ? (
                    <div className="relative h-44 w-full bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={fotoUrl}
                        alt={cat.label}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-24 items-center justify-between border-b border-slate-100 bg-slate-50 px-5">
                      <span className="flex items-center gap-2 text-xs text-slate-500">
                        <Camera className="h-4 w-4" />
                        Sem fotografia anexada
                      </span>
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                    </div>
                  )}

                  <CardContent className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cat.badgeBg} ${cat.badgeText}`}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.shortLabel}
                        </span>
                        {o.is_demo ? (
                          <Badge variant="demo">DEMONSTRAÇÃO</Badge>
                        ) : (
                          <span className="font-mono text-[11px] text-slate-500">
                            {o.codigo_publico}
                          </span>
                        )}
                      </div>

                      <p className="mt-3 line-clamp-3 text-sm text-slate-700">
                        {o.descricao}
                      </p>
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-emerald-700" />
                        {formatDateBR(o.data_ocorrencia)}
                        {o.horario_ocorrencia ? ` • ${o.horario_ocorrencia}` : ''}
                        {grav && (
                          <span
                            className={`ml-auto rounded-full border px-2 py-0.5 text-[10px] font-medium ${grav.badgeClass}`}
                          >
                            Gravidade {grav.label}
                          </span>
                        )}
                      </p>
                      <p className="flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-700" />
                        <span className="truncate">
                          {o.endereco || o.setor || 'Bairro Amaro Lanari'}
                        </span>
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
