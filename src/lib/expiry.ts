/** Opzioni di scadenza offerte dopo lo scatto. `ms = null` significa "Keep". */
export type ExpiryOption = {
  key: string;
  label: string;
  ms: number | null;
};

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const EXPIRY_OPTIONS: ExpiryOption[] = [
  { key: 'keep', label: 'Keep', ms: null },
  { key: '30min', label: '30 min', ms: 30 * MIN },
  { key: '1h', label: '1 ora', ms: HOUR },
  { key: '1d', label: '1 giorno', ms: DAY },
  { key: '1w', label: '1 settimana', ms: 7 * DAY },
];

/** Formatta il tempo rimanente (ms) come stringa breve tipo "1g 3h" / "12m" / "45s". */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return 'scaduta';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}g ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}
