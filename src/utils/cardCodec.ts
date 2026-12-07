import type { SealOption } from '../data/wishes';

export interface HolidayCardData {
  to: string;
  message: string;
  from: string;
  seal: SealOption['id'];
}

const VALID_SEALS = new Set<SealOption['id']>(['pine', 'cedar', 'anise']);

export function encodeCardToHash(card: HolidayCardData): string {
  const payload = JSON.stringify({
    t: card.to.trim(),
    m: card.message.trim(),
    f: card.from.trim(),
    s: card.seal,
  });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const base64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#card=${base64}`;
}

export type DecodeResult =
  | { status: 'none' }
  | { status: 'ok'; card: HolidayCardData }
  | { status: 'error' };

export function decodeCardFromHash(hash: string): DecodeResult {
  if (!hash.startsWith('#card=')) {
    return { status: 'none' };
  }
  const raw = hash.slice('#card='.length);
  if (!raw || raw.length > 1800) {
    return { status: 'error' };
  }

  try {
    const padded = raw.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLength));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;

    const to = typeof parsed.t === 'string' ? parsed.t.trim().slice(0, 60) : '';
    const message = typeof parsed.m === 'string' ? parsed.m.trim().slice(0, 240) : '';
    const from = typeof parsed.f === 'string' ? parsed.f.trim().slice(0, 60) : '';
    const seal =
      typeof parsed.s === 'string' && VALID_SEALS.has(parsed.s as SealOption['id'])
        ? (parsed.s as SealOption['id'])
        : 'pine';

    if (!to || !message) {
      return { status: 'error' };
    }

    return {
      status: 'ok',
      card: { to, message, from, seal },
    };
  } catch {
    return { status: 'error' };
  }
}
