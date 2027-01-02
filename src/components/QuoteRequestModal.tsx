import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { submitQuoteLead } from '../services/solarService';
import { trackEvent } from '../utils/analytics';
import type { SystemType } from '../utils/solarCalculator';

interface QuoteRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemType: SystemType;
  state: string;
  city?: string;
  recommendedKwp?: number;
  dailyWh?: number;
  estimatedCost?: number;
  initialNotes?: string;
}

export function QuoteRequestModal({
  isOpen,
  onClose,
  systemType,
  state,
  city = '',
  recommendedKwp,
  dailyWh,
  estimatedCost,
  initialNotes = '',
}: QuoteRequestModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [leadCity, setLeadCity] = useState(city);
  const [notes, setNotes] = useState(initialNotes);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setError(null);
    setSubmitted(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !phone.trim()) {
      setError('Informe seu nome e WhatsApp/telefone.');
      return;
    }

    setLoading(true);
    try {
      await submitQuoteLead({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        city: leadCity.trim() || undefined,
        state,
        system_type: systemType,
        recommended_kwp: recommendedKwp,
        daily_wh: dailyWh,
        estimated_cost: estimatedCost,
        notes: notes.trim() || undefined,
      });
      trackEvent('quote_request_sent', { state, system_type: systemType });
      setSubmitted(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar sua solicitação. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#062044]/70 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          aria-label="Fechar"
        >
          <X className="h-5 w-5" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-[#062044]">
              Solicitação enviada!
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Recebemos os dados do seu projeto{' '}
              <strong>
                {systemType === 'hibrido'
                  ? 'Híbrido'
                  : systemType === 'off_grid'
                    ? 'Off-Grid'
                    : 'On-Grid'}
              </strong>{' '}
              em <strong>{leadCity ? `${leadCity} - ${state}` : state}</strong>. Um instalador parceiro entrará em contato em breve.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 rounded-xl bg-[#062044] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B4DA2]"
            >
              Voltar ao projeto
            </button>
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFA000]/15 text-[#062044]">
                <Wrench className="h-5 w-5 text-[#FFA000]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#062044]">
                  Solicitar orçamento com instalador
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Prefere não instalar por conta própria? Envie seu dimensionamento para receber proposta.
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Seu nome *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  WhatsApp / Telefone *
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    E-mail (opcional)
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@email.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Cidade ({state})
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={leadCity}
                      onChange={(e) => setLeadCity(e.target.value)}
                      placeholder="Sua cidade"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Observações (opcional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Detalhes do telhado, horário preferido para contato..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFA000] py-2.5 text-sm font-bold text-[#062044] transition hover:bg-[#FFB703] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {loading ? 'Enviando...' : 'Enviar solicitação'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
