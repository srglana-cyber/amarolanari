'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  History,
  Download,
  LogOut,
  Lock,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { CATEGORIAS_LIST, CATEGORIAS_MAP, GRAVIDADE_MAP, STATUS_MAP } from '@/lib/constants';
import {
  ocorrenciasToCSV,
  ocorrenciasToGeoJSON,
  ocorrenciasToKML,
  triggerDownload,
} from '@/lib/geospatial/export';
import { formatDateBR } from '@/lib/utils';
import type {
  CategoriaOcorrencia,
  GravidadeOcorrencia,
  HistoricoValidacao,
  OcorrenciaAmbiental,
  StatusValidacao,
} from '@/types/ocorrencia';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';

export function AdminModerationClient({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [moderatorEmail, setModeratorEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [ocorrencias, setOcorrencias] = useState<OcorrenciaAmbiental[]>([]);
  const [historico, setHistorico] = useState<HistoricoValidacao[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusValidacao | 'todos'>('todos');
  const [activeTab, setActiveTab] = useState<'registros' | 'historico'>('registros');

  const [editing, setEditing] = useState<OcorrenciaAmbiental | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/ocorrencias');
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Acesso negado.');
        setAuthenticated(false);
        return;
      }
      setAuthenticated(true);
      setModeratorEmail(json.moderador?.email ?? null);
      setOcorrencias(json.ocorrencias ?? []);
      setHistorico(json.historico ?? []);
    } catch {
      setAuthError('Erro ao carregar dados de moderação.');
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError('Credenciais inválidas ou usuário não cadastrado.');
      return;
    }
    await loadAdminData();
  };

  const handleLogout = async () => {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthenticated(false);
    setOcorrencias([]);
  };

  const handleQuickStatus = async (
    item: OcorrenciaAmbiental,
    novoStatus: StatusValidacao,
    observacao?: string
  ) => {
    setSavingId(item.id);
    setFeedback(null);
    try {
      const updatedPhotos =
        novoStatus === 'validado'
          ? (item.fotografias ?? []).map((f) => ({ ...f, aprovada: true }))
          : item.fotografias;

      const res = await fetch(`/api/admin/ocorrencias/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status_validacao: novoStatus,
          observacao_moderacao: observacao ?? item.observacao_moderacao ?? null,
          fotografias: updatedPhotos,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || 'Erro ao atualizar situação.');
        return;
      }
      setFeedback(`Registro ${item.codigo_publico} atualizado para ${STATUS_MAP[novoStatus].label}.`);
      await loadAdminData();
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingId(editing.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/ocorrencias/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status_validacao: editing.status_validacao,
          categoria: editing.categoria,
          gravidade: editing.gravidade,
          descricao: editing.descricao,
          endereco: editing.endereco,
          setor: editing.setor,
          observacao_moderacao: editing.observacao_moderacao ?? null,
          fotografias: editing.fotografias ?? [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || 'Erro ao salvar alterações.');
        return;
      }
      setEditing(null);
      setFeedback(`Alterações salvas para ${editing.codigo_publico}.`);
      await loadAdminData();
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (item: OcorrenciaAmbiental) => {
    if (
      !window.confirm(
        `Confirma a exclusão definitiva do registro ${item.codigo_publico}? Esta ação remove também as fotografias vinculadas.`
      )
    ) {
      return;
    }
    setSavingId(item.id);
    try {
      const res = await fetch(`/api/admin/ocorrencias/${item.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setFeedback(`Registro ${item.codigo_publico} excluído.`);
        await loadAdminData();
      }
    } finally {
      setSavingId(null);
    }
  };

  const visibleRows = ocorrencias.filter((o) =>
    statusFilter === 'todos' ? true : o.status_validacao === statusFilter
  );

  const handleExport = (fmt: 'geojson' | 'csv' | 'kml') => {
    const base = `moderacao-amaro-lanari-${new Date().toISOString().slice(0, 10)}`;
    if (fmt === 'geojson') {
      triggerDownload(
        JSON.stringify(ocorrenciasToGeoJSON(visibleRows), null, 2),
        `${base}.geojson`,
        'application/geo+json;charset=utf-8'
      );
    } else if (fmt === 'csv') {
      triggerDownload(ocorrenciasToCSV(visibleRows), `${base}.csv`, 'text/csv;charset=utf-8');
    } else {
      triggerDownload(
        ocorrenciasToKML(visibleRows),
        `${base}.kml`,
        'application/vnd.google-earth.kml+xml;charset=utf-8'
      );
    }
  };

  if (!supabaseConfigured) {
    return (
      <Card className="mx-auto max-w-2xl border-amber-300 bg-amber-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-950">
            <AlertTriangle className="h-5 w-5 text-amber-700" />
            Área Administrativa — Requer Conexão com Supabase
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-amber-950">
          <p>
            A área de moderação é protegida por autenticação Supabase Auth e políticas
            de Row Level Security (RLS). Como as variáveis{' '}
            <code className="rounded bg-amber-200/70 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{' '}
            e{' '}
            <code className="rounded bg-amber-200/70 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{' '}
            ainda não foram definidas, o login administrativo encontra-se desabilitado.
          </p>
          <p className="text-xs">
            Após configurar o Supabase e executar a migração SQL, cadastre o usuário
            moderador em Authentication e insira seu <code>user_id</code> na tabela{' '}
            <code>perfis_moderadores</code>.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-slate-600">
          Verificando sessão de moderação...
        </CardContent>
      </Card>
    );
  }

  if (!authenticated) {
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-emerald-700" />
            Acesso Restrito — Moderação Técnica
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label htmlFor="admin-email">E-mail institucional</Label>
              <Input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="admin-pass">Senha</Label>
              <Input
                id="admin-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5"
              />
            </div>
            {authError && <p className="text-xs text-red-600">{authError}</p>}
            <Button type="submit" className="w-full">
              Entrar na área de moderação
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="text-xs text-slate-600">
          Sessão autenticada: <strong className="text-slate-900">{moderatorEmail}</strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'registros' ? 'default' : 'outline'}
            onClick={() => setActiveTab('registros')}
          >
            Ocorrências ({ocorrencias.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'historico' ? 'default' : 'outline'}
            onClick={() => setActiveTab('historico')}
          >
            <History className="h-4 w-4" />
            Histórico ({historico.length})
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sair
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {feedback}
        </div>
      )}

      {activeTab === 'registros' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'todos',
                  'pendente_validacao',
                  'validado',
                  'requer_complementacao',
                  'nao_confirmado',
                ] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    statusFilter === st
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {st === 'todos' ? 'Todos' : STATUS_MAP[st].label}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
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

          {visibleRows.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-600">
                Nenhum registro encontrado para este filtro.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {visibleRows.map((item) => {
                const cat = CATEGORIAS_MAP[item.categoria];
                const st = STATUS_MAP[item.status_validacao];
                return (
                  <Card key={item.id} className="bg-white">
                    <CardContent className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-900">
                              {item.codigo_publico}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cat.badgeBg} ${cat.badgeText}`}
                            >
                              {cat.label}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${st.badgeClass}`}
                            >
                              {st.label}
                            </span>
                          </div>
                          <p className="text-sm text-slate-800">{item.descricao}</p>
                          <p className="text-xs text-slate-500">
                            Data: {formatDateBR(item.data_ocorrencia)}{' '}
                            {item.horario_ocorrencia ?? ''} • Coords:{' '}
                            {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}{' '}
                            {item.endereco ? `• ${item.endereco}` : ''}
                          </p>
                          {item.fotografias?.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {item.fotografias.map((f) => (
                                <a
                                  key={f.id}
                                  href={f.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-sky-700 hover:underline"
                                >
                                  <Eye className="h-3 w-3" />
                                  Foto ({f.aprovada ? 'Aprovada' : 'Pendente'})
                                </a>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={savingId === item.id}
                            onClick={() => handleQuickStatus(item, 'validado')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Validar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={savingId === item.id}
                            onClick={() =>
                              handleQuickStatus(item, 'requer_complementacao')
                            }
                          >
                            Complementar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={savingId === item.id}
                            onClick={() => handleQuickStatus(item, 'nao_confirmado')}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Não confirmar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => setEditing(item)}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Editar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={savingId === item.id}
                            onClick={() => handleDelete(item)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Alterações e Validação</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {historico.length === 0 ? (
              <p className="text-slate-500">Nenhuma ação de moderação registrada ainda.</p>
            ) : (
              historico.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3"
                >
                  <div>
                    <strong className="font-mono text-slate-900">
                      {h.codigo_publico}
                    </strong>{' '}
                    — <span>{h.acao}</span>
                    {h.observacao && (
                      <p className="mt-0.5 text-slate-600">Obs.: {h.observacao}</p>
                    )}
                  </div>
                  <div className="text-right text-slate-500">
                    <div>{h.moderador_email ?? 'Moderador'}</div>
                    <div>{new Date(h.criado_em).toLocaleString('pt-BR')}</div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Modal simples de edição */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <Card className="max-h-[90vh] w-full max-w-xl overflow-y-auto">
            <CardHeader>
              <CardTitle>Editar Ocorrência {editing.codigo_publico}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveEdit} className="space-y-4 text-sm">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Situação</Label>
                    <select
                      value={editing.status_validacao}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          status_validacao: e.target.value as StatusValidacao,
                        })
                      }
                      className="mt-1 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                    >
                      {Object.entries(STATUS_MAP).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Categoria</Label>
                    <select
                      value={editing.categoria}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          categoria: e.target.value as CategoriaOcorrencia,
                        })
                      }
                      className="mt-1 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                    >
                      {CATEGORIAS_LIST.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Gravidade</Label>
                    <select
                      value={editing.gravidade ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          gravidade: (e.target.value || null) as GravidadeOcorrencia | null,
                        })
                      }
                      className="mt-1 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                    >
                      <option value="">Não informada</option>
                      {Object.entries(GRAVIDADE_MAP).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Setor</Label>
                    <Input
                      value={editing.setor ?? ''}
                      onChange={(e) => setEditing({ ...editing, setor: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label>Localização aproximada</Label>
                  <Input
                    value={editing.endereco ?? ''}
                    onChange={(e) => setEditing({ ...editing, endereco: e.target.value })}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Descrição</Label>
                  <Textarea
                    value={editing.descricao}
                    onChange={(e) => setEditing({ ...editing, descricao: e.target.value })}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Observação de moderação</Label>
                  <Textarea
                    value={editing.observacao_moderacao ?? ''}
                    onChange={(e) =>
                      setEditing({ ...editing, observacao_moderacao: e.target.value })
                    }
                    className="mt-1 min-h-[70px]"
                  />
                </div>

                {editing.fotografias?.length > 0 && (
                  <div className="space-y-2">
                    <Label>Moderação de fotografias</Label>
                    {editing.fotografias.map((f, idx) => (
                      <div
                        key={f.id}
                        className="flex items-center justify-between rounded border border-slate-200 p-2 text-xs"
                      >
                        <a
                          href={f.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-700 underline"
                        >
                          Fotografia #{idx + 1}
                        </a>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={Boolean(f.aprovada)}
                              onChange={(e) => {
                                const next = [...editing.fotografias];
                                next[idx] = { ...f, aprovada: e.target.checked };
                                setEditing({ ...editing, fotografias: next });
                              }}
                            />
                            Aprovada para exibição pública
                          </label>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditing({
                                ...editing,
                                fotografias: editing.fotografias.filter(
                                  (x) => x.id !== f.id
                                ),
                              });
                            }}
                          >
                            Remover
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditing(null)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={savingId === editing.id}>
                    Salvar alterações
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
