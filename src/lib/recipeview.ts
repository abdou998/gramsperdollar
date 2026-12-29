// How the recipe calculator shows an answer. Shared by the build (first example) and the browser, so both draw the same thing.
import { safe, type Line, type Total } from './recipe';
const int = (n: number) => Math.round(n).toLocaleString('en-US');
export const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/** where = "at Aldi, Houston" or "at a typical US store". */
export function summary(t: Total, servings: number, where: string): string {
  const s = (n: number) => n / servings;
  if (!t.lines.some((l) => l.food && (l.grams || l.own))) return '<p>Paste your ingredients above, one per line, with amounts.</p>';
  const out = t.lines.filter((l) => l.status === 'unknown').length;
  const free = [...new Set(t.lines.filter((l) => l.food && l.k > 5 && l.cost === undefined).map((l) => l.food!.n.split(',')[0].toLowerCase()))];
  return `<p class="big">${int(s(t.k))} calories a serving</p>
<p class="mac"><span><strong>${int(s(t.p))} g</strong> protein</span> <span><strong>${int(s(t.c))} g</strong> carbs</span> <span><strong>${int(s(t.f))} g</strong> fat</span></p>
${t.cost > 0.005 ? `<p>About <strong>$${s(t.cost).toFixed(2)}</strong> a serving ${safe(where)}${free.length ? `, without the ${safe(list(free.slice(0, 4)))}${free.length > 4 ? ' and others' : ''} (we don't have prices for ${free.length > 1 ? 'those' : 'that'})` : ''}.</p>` : ''}
${out ? `<p class="warn">${out === 1 ? '1 line isn\'t' : `${out} lines aren't`} counted yet. Fix ${out === 1 ? 'it' : 'them'} below.</p>` : ''}`;
}

/** One table row per ingredient. data-i links a row to its line. */
export function rows(lines: Line[]): string {
  return lines.map((l, i) => {
    const off = l.status === 'unknown', none = l.status === 'noamount';
    return `<tr data-i="${i}"${off ? ' class="off"' : ''}><th scope="row"><span class="ln">${safe(l.text)}</span><span class="as">${l.food ? `${safe(l.food.n)} · ` : ''}<button type="button" data-pick>${l.food ? 'change' : 'pick a food'}</button></span>${l.why ? `<span class="why">${safe(l.why)}</span>` : ''}</th>
<td class="num">${l.own ? '–' : `<input type="number" min="0" step="any" inputmode="decimal" data-g aria-label="Grams: ${safe(l.text)}" value="${l.grams ? Math.round(l.grams * 10) / 10 : ''}"${none ? ' placeholder="0"' : ''} />`}</td><td class="num" data-k>${off ? '–' : int(l.k)}</td><td class="num" data-p>${off ? '–' : `${int(l.p)} g`}</td></tr>`;
  }).join('');
}
export const foot = (t: Total) => `<tr><th scope="row">Whole recipe</th><td class="num">${int(t.lines.reduce((s, l) => s + l.grams, 0))}</td><td class="num">${int(t.k)}</td><td class="num">${int(t.p)} g</td></tr>`;
