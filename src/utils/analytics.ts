import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { getSavedAttribution } from './attribution';

const VISITOR_KEY = 'fotovya_visitor_id';
const SESSION_KEY = 'fotovya_session_id';

export type AnalyticsEventName =
  | 'page_view'
  | 'idea_analyzed'
  | 'wizard_started'
  | 'project_calculated'
  | 'login_success'
  | 'installer_whatsapp_click'
  | 'quote_modal_open'
  | 'quote_request_sent'
  | 'whatsapp_share_click';

function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

function getOrCreateStorageId(storage: Storage, key: string, prefix: string): string {
  try {
    const existing = storage.getItem(key);
    if (existing) return existing;
    const next = generateId(prefix);
    storage.setItem(key, next);
    return next;
  } catch {
    return generateId(prefix);
  }
}

export function trackEvent(
  eventName: AnalyticsEventName,
  metadata: Record<string, string | number | boolean | null> = {},
  userId?: string | null
): void {
  if (typeof window === 'undefined' || !isSupabaseConfigured || !supabase) return;

  try {
    const visitorId = getOrCreateStorageId(window.localStorage, VISITOR_KEY, 'vis');
    const sessionId = getOrCreateStorageId(window.sessionStorage, SESSION_KEY, 'ses');
    const attr = getSavedAttribution();

    void supabase
      .from('site_events')
      .insert({
        session_id: sessionId,
        visitor_id: visitorId,
        user_id: userId ?? null,
        event_name: eventName,
        source: attr?.source ?? 'direto',
        ref: attr?.ref ?? null,
        metadata,
      })
      .then(() => {
        // Silencioso: não bloqueia a experiência do usuário
      });
  } catch {
    // Nunca quebra a UI caso o analytics falhe
  }
}
