import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  MessageCircle,
} from 'lucide-react';
import { SEO_GUIDES, type SeoGuide } from '../data/seoGuides';
import type { SystemType } from '../utils/solarCalculator';

interface GuideArticleProps {
  guide: SeoGuide;
  onBackHome: () => void;
  onOpenGuide: (slug: string) => void;
  onStartWizard: (systemType: SystemType) => void;
}

export function GuideArticle({
  guide,
  onBackHome,
  onOpenGuide,
  onStartWizard,
}: GuideArticleProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/guias/${guide.slug}`
      : `https://fotovya.vercel.app/guias/${guide.slug}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${guide.title}\n\nLeia no guia Fotovya: ${shareUrl}`
  )}`;

  const related = SEO_GUIDES.filter((g) => g.slug !== guide.slug);

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <button
        type="button"
        onClick={onBackHome}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B4DA2] transition hover:text-[#062044]"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para a Fotovya
      </button>

      <header className="rounded-3xl bg-[#062044] p-7 text-white sm:p-9">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFA000] px-3 py-1 font-bold text-[#062044]">
            <BookOpen className="h-3.5 w-3.5" />
            {guide.tag}
          </span>
          <span className="text-slate-300">{guide.readTime}</span>
          <span className="text-slate-400">• Atualizado em {guide.updatedAt}</span>
        </div>

        <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">
          {guide.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
          {guide.summary}
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onStartWizard(guide.suggestedSystem)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFA000] px-5 py-2.5 text-sm font-bold text-[#062044] transition hover:bg-[#FFB703]"
          >
            {guide.ctaLabel}
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Link copiado!' : 'Copiar link'}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1ebe5d]"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        </div>
      </header>

      <div className="mt-8 space-y-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {guide.table && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[480px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  {guide.table.headers.map((header) => (
                    <th key={header} className="px-4 py-3 font-semibold">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {guide.table.rows.map((row) => (
                  <tr key={row[0]} className="hover:bg-slate-50/70">
                    {row.map((cell, idx) => (
                      <td
                        key={`${row[0]}-${idx}`}
                        className={`px-4 py-3 ${
                          idx === 0 ? 'font-bold text-[#062044]' : 'text-slate-700'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {guide.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-bold text-[#062044]">
              {section.heading}
            </h2>
            <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-700">
              {section.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {section.bullets && (
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {section.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <div className="rounded-2xl border border-[#FFA000]/40 bg-amber-50 p-5 text-center sm:flex sm:items-center sm:justify-between sm:text-left">
          <div>
            <h3 className="font-bold text-[#062044]">
              Quer o cálculo exato para o seu caso?
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Informe seu estado, consumo ou equipamentos e receba a lista completa em segundos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartWizard(guide.suggestedSystem)}
            className="mt-4 inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#062044] px-5 py-2.5 text-sm font-bold text-[#FFA000] transition hover:bg-[#0B4DA2] hover:text-white sm:mt-0"
          >
            Dimensionar grátis
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Outros guias (links internos para SEO) */}
      <section className="mt-10">
        <h2 className="mb-4 text-lg font-bold text-[#062044]">
          Outros guias práticos
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {related.map((item) => (
            <a
              key={item.slug}
              href={`/guias/${item.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onOpenGuide(item.slug);
              }}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[#0B4DA2]/40"
            >
              <div>
                <span className="text-[10px] font-bold uppercase text-[#0B4DA2]">
                  {item.tag}
                </span>
                <h3 className="mt-1 text-sm font-bold text-[#062044]">
                  {item.title}
                </h3>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0B4DA2]">
                Ler guia
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </article>
  );
}
