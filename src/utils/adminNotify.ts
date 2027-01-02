import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export type AdminNotificationType =
  | 'cadastro'
  | 'alteracao'
  | 'pagamento'
  | 'inadimplencia'
  | 'lead';

export function notifyAdminEmail(payload: {
  eventType: AdminNotificationType;
  title: string;
  details: Record<string, string | number | boolean | null | undefined>;
}): void {
  if (!isSupabaseConfigured || !supabase) return;
  void supabase.functions
    .invoke('notify-admin-email', { body: payload })
    .catch(() => {
      // Silencioso: não interrompe o fluxo do usuário
    });
}
