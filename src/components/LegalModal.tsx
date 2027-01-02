import { ShieldCheck, X } from 'lucide-react';

export type LegalDocType = 'termos' | 'privacidade';

interface LegalModalProps {
  docType: LegalDocType | null;
  onClose: () => void;
}

export function LegalModal({ docType, onClose }: LegalModalProps) {
  if (!docType) return null;

  const isTerms = docType === 'termos';

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#062044]/70 p-4 backdrop-blur-sm">
      <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#062044] text-[#FFA000]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#062044]">
              {isTerms ? 'Termos de Uso' : 'Política de Privacidade (LGPD)'}
            </h2>
            <p className="text-xs text-slate-500">
              Fotovya • Última atualização: 02/01/2027
            </p>
          </div>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          {isTerms ? (
            <>
              <p>
                A <strong>Fotovya</strong> é uma plataforma informativa e de apoio ao dimensionamento preliminar de sistemas de energia solar On-Grid e Off-Grid.
              </p>
              <p>
                <strong>1. Estimativas técnicas e financeiras:</strong> os cálculos de potência, quantidade de placas, banco de baterias, preços médios, geração estimada e payback são referências aproximadas. Sempre valide o projeto final com um engenheiro ou técnico habilitado (ART/TRT quando aplicável).
              </p>
              <p>
                <strong>2. Parceiros e instaladores:</strong> a Fotovya facilita o contato entre clientes e instaladores/empresas cadastrados, mas não executa diretamente obras nem responde por garantias contratuais firmadas entre as partes.
              </p>
              <p>
                <strong>3. Planos e pagamentos:</strong> cobranças dos planos pagos são processadas de forma segura via Mercado Pago. Dúvidas, suporte ou solicitações podem ser feitas pelo WhatsApp <strong>(21) 99065-1614</strong> ou Instagram <strong>@fotovya</strong>.
              </p>
            </>
          ) : (
            <>
              <p>
                Em conformidade com a <strong>Lei Geral de Proteção de Dados (LGPD — Lei 13.709/2018)</strong>, a Fotovya coleta apenas os dados necessários para o funcionamento da plataforma.
              </p>
              <p>
                <strong>1. Dados coletados:</strong> nome, e-mail, dados de autenticação (E-mail/Google via Supabase Auth), projetos dimensionados, observações do cliente e dados de contato quando o usuário solicita orçamento ou se cadastra como instalador parceiro.
              </p>
              <p>
                <strong>2. Uso e segurança:</strong> seus projetos são protegidos por políticas de acesso (Row Level Security) e vinculados exclusivamente à sua conta. Não vendemos seus dados pessoais a terceiros.
              </p>
              <p>
                <strong>3. Seus direitos:</strong> você pode solicitar acesso, correção ou exclusão dos seus dados a qualquer momento pelo WhatsApp <strong>(21) 99065-1614</strong> ou Instagram <strong>@fotovya</strong>.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#062044] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0B4DA2]"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
