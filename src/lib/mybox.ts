// The reader's personal space, kept on this device only (localStorage). No accounts, nothing sent to us.
// Used by client scripts: saved recipes, recently viewed, private notes and "I cooked this".
const K = { saved: 'gpd-saved', recent: 'gpd-recent', notes: 'gpd-notes', cooked: 'gpd-cooked' } as const;

function read<T>(k: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem(k) || 'null') as T) ?? fallback; } catch { return fallback; }
}
function write(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode / storage full: feature just doesn't persist */ }
}
const changed = () => window.dispatchEvent(new Event('gpd-mybox'));

export const saved = () => read<Record<string, number>>(K.saved, {});
export const isSaved = (slug: string) => slug in saved();
export function toggleSave(slug: string): boolean {
  const m = saved();
  if (m[slug]) delete m[slug]; else m[slug] = Date.now();
  write(K.saved, m); changed();
  return slug in m;
}

export const recent = () => read<string[]>(K.recent, []);
export function addRecent(slug: string) {
  write(K.recent, [slug, ...recent().filter((s) => s !== slug)].slice(0, 12));
}

export const notes = () => read<Record<string, string>>(K.notes, {});
export function setNote(slug: string, text: string) {
  const n = notes();
  if (text.trim()) n[slug] = text; else delete n[slug];
  write(K.notes, n); changed();
}

export const cooked = () => read<Record<string, string[]>>(K.cooked, {});
export function addCooked(slug: string): string[] {
  const c = cooked();
  (c[slug] ??= []).push(new Date().toISOString().slice(0, 10));
  write(K.cooked, c); changed();
  return c[slug];
}
export function undoCooked(slug: string): string[] {
  const c = cooked();
  c[slug]?.pop();
  if (!c[slug]?.length) delete c[slug];
  write(K.cooked, c); changed();
  return c[slug] ?? [];
}

// Same tiers as src/lib/value.ts (keep in step).
export function tier(v: number) {
  return v >= 25 ? { key: 'top', label: 'Top value' } : v >= 15 ? { key: 'good', label: 'Good value' } : { key: 'pricier', label: 'Pricier protein' };
}
