// Data share cards made by tools/make_og.py (public/og/<name>.png, 1200x675). Returns undefined if a card doesn't exist yet.
import fs from 'node:fs';
import path from 'node:path';

export const OG_SIZE: [number, number] = [1200, 675];
export function ogCard(name: string, site: URL): string | undefined {
  return fs.existsSync(path.join(process.cwd(), 'public', 'og', `${name}.png`)) ? new URL(`/og/${name}.png`, site).href : undefined;
}
