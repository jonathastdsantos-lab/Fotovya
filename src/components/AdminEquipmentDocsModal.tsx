import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { EquipmentDocumentRow, EquipmentPriceHistoryRow } from '../services/libraryService';

interface AdminEquipmentDocsModalProps {
  equipmentId: string;
  equipmentLabel: string;
  onClose: () => void;
}

interface ImageRow {
  id: string;
  image_url: string;
  alt_text: string | null;
}

type ModalTab = 'docs' | 'images' | 'prices';

const DOC_TYPES = [
  { value: 'datasheet', label: 'Datasheet PDF' },
  { value: 'manual_instalacao', label: 'Manual de instalação' },
  { value: 'manual_operacao', label: 'Manual de operação' },
  { value: 'certificado', label: 'Certificado' },
  { value: 'desenho_tecnico', label: 'Desenho técnico' },
  { value: 'garantia', label: 'Garantia' },
  { value: 'outro', label: 'Outro' },
];

export function AdminEquipmentDocsModal({
  equipmentId,
  equipmentLabel,
  onClose,
}: AdminEquipmentDocsModalProps) {
  const [tab, setTab] = useState<ModalTab>('docs');
  const [docs, setDocs] = useState<EquipmentDocumentRow[]>([]);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [prices, setPrices] = useState<EquipmentPriceHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Docs
  const [docType, setDocType] = useState('datasheet');
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [version, setVersion] = useState('');

  // Form Images
  const [newImgUrl, setNewImgUrl] = useState('');
  const [newImgAlt, setNewImgAlt] = useState('');

  // Form Prices
  const [newPrice, setNewPrice] = useState('');
  const [supplier, setSupplier] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');

  const loadAll = async () => {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    const [dRes, iRes, pRes] = await Promise.all([
      supabase
        .from('equipment_documents')
        .select('*')
        .eq('equipment_id', equipmentId)
        .order('uploaded_at', { ascending: false }),
      supabase
        .from('equipment_images')
        .select('id, image_url, alt_text')
        .eq('equipment_id', equipmentId)
        .order('sort_order', { ascending: true }),
      supabase
        .from('equipment_price_history')
        .select('*')
        .eq('equipment_id', equipmentId)
        .order('quoted_at', { ascending: false }),
    ]);

    if (dRes.error || iRes.error || pRes.error) {
      setError('Confirme se a migration da ETAPA 1 foi executada no Supabase.');
    }
    setDocs((dRes.data ?? []) as EquipmentDocumentRow[]);
    setImages((iRes.data ?? []) as ImageRow[]);
    setPrices((pRes.data ?? []) as EquipmentPriceHistoryRow[]);
    setLoading(false);
  };

  useEffect(() => {
    void loadAll();
  }, [equipmentId]);

  const handleAddDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !fileName.trim() || !fileUrl.trim()) return;
    setSaving(true);
    setError(null);
    const { error: err } = await supabase.from('equipment_documents').insert({
      equipment_id: equipmentId,
      doc_type: docType,
      file_name: fileName.trim(),
      file_url: fileUrl.trim(),
      version: version.trim() || null,
      validation_status: 'pendente',
    });
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    setFileName('');
    setFileUrl('');
    setVersion('');
    await loadAll();
  };

  const handleAddImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !newImgUrl.trim()) return;
    setSaving(true);
    setError(null);
    const { error: err } = await supabase.from('equipment_images').insert({
      equipment_id: equipmentId,
      image_url: newImgUrl.trim(),
      alt_text: newImgAlt.trim() || equipmentLabel,
      sort_order: images.length,
    });
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    setNewImgUrl('');
    setNewImgAlt('');
    await loadAll();
  };

  const handleAddPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const numeric = Number(newPrice.replace(',', '.'));
    if (Number.isNaN(numeric) || numeric < 0) {
      setError('Informe um preço válido.');
      return;
    }
    setSaving(true);
    setError(null);
    const { error: err } = await supabase.from('equipment_price_history').insert({
      equipment_id: equipmentId,
      price: numeric,
      currency: 'BRL',
      supplier: supplier.trim() || null,
      source_url: sourceUrl.trim() || null,
    });
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    setNewPrice('');
    setSupplier('');
    setSourceUrl('');
    await loadAll();
  };

  const removeRow = async (
    table: 'equipment_documents' | 'equipment_images' | 'equipment_price_history',
    id: string
  ) => {
    if (!supabase) return;
    await supabase.from(table).delete().eq('id', id);
    await loadAll();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#062044]/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Fechar"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFA000]">
          Acervo Técnico
        </span>
        <h2 className="text-xl font-bold text-[#062044]">{equipmentLabel}</h2>

        <div className="mt-4 flex gap-2 border-b border-slate-200 pb-2">
          {(
            [
              { id: 'docs', label: `Documentos (${docs.length})` },
              { id: 'images', label: `Imagens (${images.length})` },
              { id: 'prices', label: `Histórico Preços (${prices.length})` },
            ] as Array<{ id: ModalTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-[#062044] text-[#FFA000]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[#0B4DA2]" />
          </div>
        ) : tab === 'docs' ? (
          <div className="mt-4 space-y-4">
            <form onSubmit={handleAddDoc} className="grid gap-2.5 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              >
                {DOC_TYPES.map((dt) => (
                  <option key={dt.value} value={dt.value}>
                    {dt.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="Versão (ex: v2.1)"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="Nome do documento"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="url"
                required
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="URL do PDF (https://...)"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#062044] px-3 py-2 text-xs font-bold text-[#FFA000] sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar documento
              </button>
            </form>

            <div className="space-y-2">
              {docs.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#0B4DA2]" />
                    <div>
                      <p className="font-bold text-[#062044]">{d.file_name}</p>
                      <p className="text-[10px] text-slate-500">
                        {d.doc_type} {d.version ? `• ${d.version}` : ''} • {d.validation_status}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="text-[#0B4DA2]">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => removeRow('equipment_documents', d.id)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : tab === 'images' ? (
          <div className="mt-4 space-y-4">
            <form onSubmit={handleAddImage} className="grid gap-2.5 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
              <input
                type="url"
                required
                value={newImgUrl}
                onChange={(e) => setNewImgUrl(e.target.value)}
                placeholder="URL da imagem (https://...)"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                value={newImgAlt}
                onChange={(e) => setNewImgAlt(e.target.value)}
                placeholder="Descrição (opcional)"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#062044] px-3 py-2 text-xs font-bold text-[#FFA000] sm:col-span-2"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Adicionar imagem
              </button>
            </form>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((img) => (
                <div key={img.id} className="relative rounded-xl border border-slate-200 p-2">
                  <img
                    src={img.image_url}
                    alt={img.alt_text || equipmentLabel}
                    className="h-24 w-full rounded-lg object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => removeRow('equipment_images', img.id)}
                    className="absolute right-2 top-2 rounded-md bg-white/90 p-1 text-red-600 shadow"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <form onSubmit={handleAddPrice} className="grid gap-2.5 rounded-xl bg-slate-50 p-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="Preço (R$)"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Fornecedor"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="Link da cotação"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#062044] px-3 py-2 text-xs font-bold text-[#FFA000] sm:col-span-3"
              >
                <Plus className="h-3.5 w-3.5" />
                Registrar cotação
              </button>
            </form>

            <div className="space-y-2">
              {prices.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#062044]">
                      {Number(p.price).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {p.supplier || 'Referência'} •{' '}
                      {new Date(p.quoted_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow('equipment_price_history', p.id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
