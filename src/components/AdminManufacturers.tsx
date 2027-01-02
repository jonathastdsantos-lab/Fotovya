import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { EquipmentManufacturerRow } from '../services/libraryService';

export function AdminManufacturers() {
  const [items, setItems] = useState<EquipmentManufacturerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async () => {
    if (!supabase) {
      setError('Supabase não configurado.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('equipment_manufacturers')
      .select('*')
      .order('name', { ascending: true });

    if (fetchError) {
      setError(
        'Não foi possível carregar fabricantes. Confirme se a migration da ETAPA 1 foi executada.'
      );
    } else {
      setItems((data ?? []) as EquipmentManufacturerRow[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !name.trim()) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase
      .from('equipment_manufacturers')
      .insert({
        name: name.trim(),
        country: country.trim() || null,
        website_url: websiteUrl.trim() || null,
        status: 'ativo',
      });

    setSaving(false);
    if (insertError) {
      setError(
        insertError.code === '23505'
          ? 'Esse fabricante já está cadastrado.'
          : insertError.message
      );
      return;
    }
    setName('');
    setCountry('');
    setWebsiteUrl('');
    flash('Fabricante cadastrado com sucesso!');
    await load();
  };

  const toggleStatus = async (item: EquipmentManufacturerRow) => {
    if (!supabase) return;
    const nextStatus = item.status === 'ativo' ? 'inativo' : 'ativo';
    const { error: updateError } = await supabase
      .from('equipment_manufacturers')
      .update({ status: nextStatus })
      .eq('id', item.id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setItems((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, status: nextStatus } : m))
    );
  };

  const handleDelete = async (item: EquipmentManufacturerRow) => {
    if (!supabase) return;
    if (!window.confirm(`Excluir o fabricante "${item.name}"?`)) return;
    const { error: delError } = await supabase
      .from('equipment_manufacturers')
      .delete()
      .eq('id', item.id);
    if (delError) {
      setError(delError.message);
      return;
    }
    setItems((prev) => prev.filter((m) => m.id !== item.id));
    flash(`"${item.name}" removido.`);
  };

  const filtered = items.filter((m) =>
    m.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <section className="mx-auto w-full max-w-6xl">
      <div className="mb-6 rounded-2xl bg-[#062044] p-6 text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#FFA000]">
          Biblioteca Técnica • Fotovya
        </span>
        <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold">
          <Building2 className="h-6 w-6 text-[#FFA000]" />
          Fabricantes ({items.length})
        </h2>
        <p className="mt-1 text-sm text-slate-300">
          Gerencie marcas de módulos, inversores, baterias, estações portáteis e acessórios sem duplicidades.
        </p>
      </div>

      {feedback && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {feedback}
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome do fabricante (ex: Sungrow)"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
        />
        <input
          type="text"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder="País (opcional)"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
        />
        <input
          type="url"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          placeholder="Site oficial (https://...)"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FFA000] px-4 py-2 text-sm font-bold text-[#062044] transition hover:bg-[#FFB703] disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Adicionar
        </button>
      </form>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filtrar fabricante..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B4DA2]"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B4DA2]" />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <article
              key={m.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="min-w-0">
                <h3 className="truncate font-bold text-[#062044]">{m.name}</h3>
                <p className="text-xs text-slate-500">
                  {m.country || 'País não informado'} •{' '}
                  <span
                    className={
                      m.status === 'ativo' ? 'text-emerald-700' : 'text-slate-400'
                    }
                  >
                    {m.status === 'ativo' ? 'Ativo' : 'Inativo'}
                  </span>
                </p>
                {m.website_url && (
                  <a
                    href={m.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B4DA2] hover:underline"
                  >
                    Site oficial
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => toggleStatus(m)}
                  title={m.status === 'ativo' ? 'Desativar' : 'Ativar'}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                >
                  <Power className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m)}
                  title="Excluir"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
