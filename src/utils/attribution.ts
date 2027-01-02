const STORAGE_KEY = 'fotovya_source_attribution';

export interface AttributionData {
  source: string;
  medium?: string;
  campaign?: string;
  ref?: string;
  capturedAt: string;
}

export function captureAttribution(): AttributionData | null {
  if (typeof window === 'undefined') return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const source =
      params.get('utm_source') || params.get('origem') || params.get('source');
    const ref = params.get('ref') || params.get('parceiro');
    const medium = params.get('utm_medium') || undefined;
    const campaign = params.get('utm_campaign') || undefined;

    if (source || ref) {
      const data: AttributionData = {
        source: (source || 'parceiro').toLowerCase(),
        medium,
        campaign,
        ref: ref || undefined,
        capturedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data;
    }

    const existing = window.localStorage.getItem(STORAGE_KEY);
    return existing ? (JSON.parse(existing) as AttributionData) : null;
  } catch {
    return null;
  }
}

export function getSavedAttribution(): AttributionData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AttributionData) : null;
  } catch {
    return null;
  }
}
