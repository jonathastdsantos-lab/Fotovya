import { MessageCircle } from 'lucide-react';

interface ShareWhatsAppButtonProps {
  title: string;
  systemType: 'on_grid' | 'off_grid' | 'hibrido';
  location: string;
  summaryLines: string[];
  estimatedCost?: number;
}

export function ShareWhatsAppButton({
  title,
  systemType,
  location,
  summaryLines,
  estimatedCost,
}: ShareWhatsAppButtonProps) {
  const handleShare = () => {
    const typeLabel =
      systemType === 'off_grid'
        ? 'Off-Grid (Autônomo com baterias)'
        : systemType === 'hibrido'
          ? 'Híbrido / Modular'
          : 'On-Grid (Conectado à rede)';

    const costText =
      estimatedCost && estimatedCost > 0
        ? `\n*Custo estimado:* ${estimatedCost.toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
          })}`
        : '';

    const message = [
      `☀️ *Projeto Solar — Fotovya*`,
      ``,
      `*Projeto:* ${title}`,
      `*Sistema:* ${typeLabel}`,
      `*Local:* ${location}`,
      ``,
      `*Resumo técnico:*`,
      ...summaryLines.map((line) => `• ${line}`),
      costText,
      ``,
      `_Gerado na plataforma Fotovya — Seu projeto solar começa aqui._`,
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1ebe5d] print:hidden"
    >
      <MessageCircle className="h-4 w-4" />
      WhatsApp
    </button>
  );
}
