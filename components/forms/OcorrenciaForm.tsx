'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPin,
  ShieldAlert,
  Trash2,
  Send,
} from 'lucide-react';
import {
  CATEGORIAS_LIST,
  GRAVIDADE_MAP,
  SITE_METADATA,
} from '@/lib/constants';
import { RUAS_AMARO_LANARI } from '@/lib/geospatial/ruas-amaro';
import { stripImageExifAndCompress } from '@/lib/geospatial/spatial';
import {
  ocorrenciaSubmitSchema,
  type OcorrenciaSubmitInput,
} from '@/lib/validation/ocorrencia';
import { LocationPickerWrapper } from '@/components/map/MapWrappers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const MAX_FOTOS = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function OcorrenciaForm() {
  const searchParams = useSearchParams();
  const [formStartedAt] = useState(() => Date.now());
  const [locationTab, setLocationTab] = useState<'mapa' | 'gps' | 'manual'>('mapa');
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [selectedStreet, setSelectedStreet] = useState('');
  const [fotos, setFotos] = useState<Array<{ file: File; preview: string }>>([]);
  const [fotoError, setFotoError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    codigoPublico: string;
    modoDemonstracao: boolean;
    mensagem: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<OcorrenciaSubmitInput>({
    resolver: zodResolver(ocorrenciaSubmitSchema),
    defaultValues: {
      data_ocorrencia: new Date().toISOString().slice(0, 10),
      horario_ocorrencia: '',
      descricao: '',
      endereco: '',
      setor: '',
      informacoes_complementares: '',
      gravidade: null,
      website_hp: '',
      form_started_at: formStartedAt,
    },
  });

  const latVal = watch('latitude');
  const lngVal = watch('longitude');

  // Preencher coordenadas se vieram de "Registrar neste local" no mapa
  useEffect(() => {
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    if (latParam && lngParam) {
      const lat = Number(latParam);
      const lng = Number(lngParam);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        setValue('latitude', Number(lat.toFixed(6)), { shouldValidate: true });
        setValue('longitude', Number(lng.toFixed(6)), { shouldValidate: true });
      }
    }
  }, [searchParams, setValue]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocalização não disponível neste navegador.');
      return;
    }
    setGpsStatus('Obtendo coordenadas do dispositivo...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setValue('latitude', lat, { shouldValidate: true });
        setValue('longitude', lng, { shouldValidate: true });
        setGpsStatus(
          `Localização obtida com sucesso (precisão aproximada de ${Math.round(
            pos.coords.accuracy
          )} m).`
        );
      },
      () => {
        setGpsStatus(
          'Não foi possível obter a localização. Verifique a permissão no navegador ou marque no mapa.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSelectStreet = (nomeRua: string) => {
    setSelectedStreet(nomeRua);
    const found = RUAS_AMARO_LANARI.find((r) => r.nome === nomeRua);
    if (found) {
      setValue('latitude', found.lat, { shouldValidate: true });
      setValue('longitude', found.lng, { shouldValidate: true });
      setValue('endereco', found.nome);
    }
  };

  const handleFotosChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFotoError(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    if (fotos.length + files.length > MAX_FOTOS) {
      setFotoError(`Você pode anexar no máximo ${MAX_FOTOS} fotografias por registro.`);
      e.target.value = '';
      return;
    }

    const nextItems: Array<{ file: File; preview: string }> = [];
    for (const raw of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(raw.type)) {
        setFotoError('Formatos aceitos: JPEG, PNG ou WebP.');
        continue;
      }
      if (raw.size > MAX_FILE_BYTES * 2) {
        setFotoError(`A imagem "${raw.name}" é muito grande (máximo 5 MB após ajuste).`);
        continue;
      }
      try {
        // Remove metadados EXIF (GPS/aparelho) antes de preparar o envio
        const cleaned = await stripImageExifAndCompress(raw);
        if (cleaned.size > MAX_FILE_BYTES) {
          setFotoError(`A imagem "${raw.name}" excede 5 MB mesmo após compressão.`);
          continue;
        }
        const preview = URL.createObjectURL(cleaned);
        nextItems.push({ file: cleaned, preview });
      } catch {
        setFotoError(`Não foi possível processar a imagem "${raw.name}".`);
      }
    }

    setFotos((prev) => [...prev, ...nextItems]);
    e.target.value = '';
  };

  const removeFoto = (idx: number) => {
    setFotos((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const onSubmit = async (values: OcorrenciaSubmitInput) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const fd = new FormData();
      fd.append(
        'payload',
        JSON.stringify({
          ...values,
          form_started_at: formStartedAt,
        })
      );
      fotos.forEach((f) => fd.append('fotos', f.file));

      const res = await fetch('/api/ocorrencias', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || 'Não foi possível enviar o registro.');
        return;
      }

      setConfirmation({
        codigoPublico: json.codigo_publico,
        modoDemonstracao: Boolean(json.modoDemonstracao),
        mensagem: json.mensagem,
      });
    } catch {
      setSubmitError('Falha de comunicação ao enviar o registro. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <Card className="mx-auto max-w-2xl border-emerald-200 bg-white shadow-md">
        <CardContent className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          {confirmation.modoDemonstracao && (
            <div className="mt-4">
              <Badge variant="demo">MODO DEMONSTRAÇÃO</Badge>
            </div>
          )}
          <h2 className="mt-4 text-2xl font-bold text-slate-900">
            Registro recebido com sucesso
          </h2>
          <p className="mt-2 text-sm text-slate-600">{confirmation.mensagem}</p>

          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-800">
              Identificador público da ocorrência
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-900">
              {confirmation.codigoPublico}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              Situação inicial: <strong>Pendente de validação</strong>
            </p>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setFotos([]);
                reset({
                  data_ocorrencia: new Date().toISOString().slice(0, 10),
                  horario_ocorrencia: '',
                  descricao: '',
                  endereco: '',
                  setor: '',
                  informacoes_complementares: '',
                  gravidade: null,
                  website_hp: '',
                  form_started_at: Date.now(),
                });
              }}
            >
              Registrar outra ocorrência
            </Button>
            <Button asChild variant="outline">
              <Link href="/mapa">Ir para o Mapa Colaborativo</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Campo Honeypot anti-spam */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        {...register('website_hp')}
      />

      {/* Aviso institucional de emergências */}
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 sm:text-sm">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <p className="leading-relaxed">{SITE_METADATA.emergencyDisclaimer}</p>
        </div>
      </div>

      {/* 1. O que aconteceu */}
      <Card>
        <CardHeader>
          <CardTitle>1. Caracterização da ocorrência</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="categoria">Categoria da ocorrência *</Label>
            <select
              id="categoria"
              {...register('categoria')}
              className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Selecione uma categoria...</option>
              {CATEGORIAS_LIST.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
            {errors.categoria && (
              <p className="mt-1 text-xs text-red-600">{errors.categoria.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="data_ocorrencia">Data da ocorrência *</Label>
              <Input
                id="data_ocorrencia"
                type="date"
                className="mt-1.5"
                {...register('data_ocorrencia')}
              />
              {errors.data_ocorrencia && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.data_ocorrencia.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="horario_ocorrencia">Horário aproximado (opcional)</Label>
              <Input
                id="horario_ocorrencia"
                type="time"
                className="mt-1.5"
                {...register('horario_ocorrencia')}
              />
              {errors.horario_ocorrencia && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.horario_ocorrencia.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="gravidade">Intensidade percebida (opcional)</Label>
              <select
                id="gravidade"
                {...register('gravidade', {
                  setValueAs: (v) => (v === '' ? null : v),
                })}
                className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm"
              >
                <option value="">Não informada</option>
                {Object.entries(GRAVIDADE_MAP).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="descricao">Descrição do problema *</Label>
            <Textarea
              id="descricao"
              className="mt-1.5"
              placeholder="Descreva o que foi observado (ex.: água acumulada na esquina, bueiro entupido por lama, surgimento de sulco erosivo após chuva...)."
              {...register('descricao')}
            />
            {errors.descricao && (
              <p className="mt-1 text-xs text-red-600">{errors.descricao.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="informacoes_complementares">
              Informações complementares (opcional)
            </Label>
            <Input
              id="informacoes_complementares"
              className="mt-1.5"
              placeholder="Ex.: Ocorre com frequência em chuvas fortes; afeta passagem de pedestres..."
              {...register('informacoes_complementares')}
            />
          </div>
        </CardContent>
      </Card>

      {/* 2. Localização geográfica */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-700" />
            2. Localização geográfica *
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={locationTab === 'mapa' ? 'default' : 'outline'}
              onClick={() => setLocationTab('mapa')}
            >
              Selecionar no mapa
            </Button>
            <Button
              type="button"
              size="sm"
              variant={locationTab === 'gps' ? 'default' : 'outline'}
              onClick={() => setLocationTab('gps')}
            >
              <LocateFixed className="h-4 w-4" />
              Usar localização do dispositivo
            </Button>
            <Button
              type="button"
              size="sm"
              variant={locationTab === 'manual' ? 'default' : 'outline'}
              onClick={() => setLocationTab('manual')}
            >
              Informar via ou coordenadas
            </Button>
          </div>

          {locationTab === 'mapa' && (
            <LocationPickerWrapper
              latitude={typeof latVal === 'number' && !Number.isNaN(latVal) ? latVal : null}
              longitude={typeof lngVal === 'number' && !Number.isNaN(lngVal) ? lngVal : null}
              onSelectLocation={(lat, lng) => {
                setValue('latitude', lat, { shouldValidate: true });
                setValue('longitude', lng, { shouldValidate: true });
              }}
            />
          )}

          {locationTab === 'gps' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <p className="text-xs text-slate-600">
                Ao autorizar o acesso à localização no navegador, suas coordenadas
                atuais serão preenchidas automaticamente. A localização é usada apenas
                para posicionar o ponto da ocorrência.
              </p>
              <Button type="button" onClick={handleUseGps}>
                <LocateFixed className="h-4 w-4" />
                Capturar minha posição atual
              </Button>
              {gpsStatus && (
                <p className="text-xs font-medium text-sky-800">{gpsStatus}</p>
              )}
            </div>
          )}

          {locationTab === 'manual' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div>
                <Label htmlFor="rua_ref">
                  Selecionar logradouro em Amaro Lanari (referência do arruamento)
                </Label>
                <select
                  id="rua_ref"
                  value={selectedStreet}
                  onChange={(e) => handleSelectStreet(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm"
                >
                  <option value="">Escolha uma rua para posicionar o ponto...</option>
                  {RUAS_AMARO_LANARI.map((rua) => (
                    <option key={rua.nome} value={rua.nome}>
                      {rua.nome}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[11px] text-slate-600">
                Ou informe diretamente a latitude e longitude em graus decimais (WGS84 /
                SIRGAS 2000):
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="latitude">Latitude *</Label>
              <Input
                id="latitude"
                type="number"
                step="0.000001"
                placeholder="-19.526817"
                className="mt-1.5 font-mono text-xs"
                {...register('latitude', { valueAsNumber: true })}
              />
              {errors.latitude && (
                <p className="mt-1 text-xs text-red-600">{errors.latitude.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="longitude">Longitude *</Label>
              <Input
                id="longitude"
                type="number"
                step="0.000001"
                placeholder="-42.574580"
                className="mt-1.5 font-mono text-xs"
                {...register('longitude', { valueAsNumber: true })}
              />
              {errors.longitude && (
                <p className="mt-1 text-xs text-red-600">{errors.longitude.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="endereco">
                Via aproximada ou ponto de referência (opcional)
              </Label>
              <Input
                id="endereco"
                className="mt-1.5"
                placeholder="Ex.: Esquina da Rua Minas Gerais com Av. Brasília"
                {...register('endereco')}
              />
            </div>
            <div>
              <Label htmlFor="setor">Setor ou trecho do bairro (opcional)</Label>
              <Input
                id="setor"
                className="mt-1.5"
                placeholder="Ex.: Parte baixa, proximidades da escola..."
                {...register('setor')}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Fotografias */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-emerald-700" />
            3. Registro fotográfico (opcional — até {MAX_FOTOS} imagens)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
            <strong>Orientação de segurança:</strong> {SITE_METADATA.photoSafetyTip}
          </div>

          <div>
            <Label htmlFor="fotos_input">Selecionar fotografias (JPEG, PNG ou WebP, máx. 5 MB cada)</Label>
            <Input
              id="fotos_input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFotosChange}
              className="mt-1.5 cursor-pointer"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Para proteger sua privacidade (LGPD), metadados EXIF das imagens são
              removidos automaticamente no navegador antes do envio.
            </p>
            {fotoError && <p className="mt-1 text-xs text-red-600">{fotoError}</p>}
          </div>

          {fotos.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {fotos.map((item, idx) => (
                <div
                  key={item.preview}
                  className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.preview}
                    alt={`Pré-visualização ${idx + 1}`}
                    className="h-28 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeFoto(idx)}
                    className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white hover:bg-red-600"
                    aria-label="Remover fotografia"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Privacidade e envio */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
        Não solicitamos seu nome, telefone, CPF ou endereço residencial. Ao enviar este
        registro, você concorda com a{' '}
        <Link href="/privacidade" className="font-semibold text-emerald-700 underline">
          Política de Privacidade e Termo de Participação Voluntária
        </Link>
        . Todos os registros passam por validação técnica antes de aparecerem como
        ocorrências confirmadas no mapa público.
      </div>

      {submitError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
          <Send className="h-4 w-4" />
          {submitting ? 'Enviando registro...' : 'Enviar ocorrência ambiental'}
        </Button>
      </div>
    </form>
  );
}
