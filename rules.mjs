export const TIERS = {
  plankton: { name: 'Plankton', score: 10, emoji: '🫧', color: '#8fa3c4', blurb: 'The answer everyone blurts out.' },
  tooclever: { name: 'Too Clever', score: 15, emoji: '🤡', color: '#ff9f43', blurb: 'The obscure answer the whole school thought of.' },
  schooler: { name: 'Schooler', score: 30, emoji: '🐟', color: '#4de3ff', blurb: 'Solid — swims with the school.' },
  rare: { name: 'Rare', score: 60, emoji: '🦑', color: '#ff5252', blurb: 'An uncommon answer. Nice pull.' },
  deepcut: { name: 'Deep Cut', score: 85, emoji: '🏮', color: '#9d7bff', blurb: 'True obscurity. Few go this deep.' },
  krillion: { name: 'One in a Krillion', score: 100, emoji: '🌟', color: '#ffd166', blurb: 'The designated gem. Trench floor.' },
};
export const BANDS = [
  { min: 0, max: 150, tier: 'plankton', name: 'Plankton', text: 'Plenty of ocean left down there.' },
  { min: 151, max: 250, tier: 'schooler', name: 'Schooler', text: 'Swimming with the school.' },
  { min: 251, max: 350, tier: 'rare', name: 'Rare', text: 'Below the thermocline. Nice.' },
  { min: 351, max: 449, tier: 'deepcut', name: 'Deep cut', text: 'Seriously deep dive.' },
  { min: 450, max: 700, tier: 'krillion', name: 'One in a krillion', text: 'Trench dweller. Absurd.' },
];
export const ROUND_MS = 25000;
export const PREVIEW_MS = 3000;
export const ROUNDS = 7;
export const bandFor = score => [...BANDS].reverse().find(b => score >= b.min) || BANDS[0];
export const normalize = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
export function etDate(now = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
}
export function resetAt(date) {
  const next = new Date(date + 'T12:00:00Z'); next.setUTCDate(next.getUTCDate() + 1);
  const day = next.toISOString().slice(0, 10);
  const probe = new Date(day + 'T04:00:00Z');
  return etDate(probe) === day ? probe.getTime() : Date.parse(day + 'T05:00:00Z');
}
export function distance(a, b, limit = Infinity) {
  // Optimal-string-alignment distance: catches insertions, deletions,
  // substitutions, and adjacent transposed letters ("swiming", "teh").
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  const rows = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) rows[i][0] = i;
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
      rowMin = Math.min(rowMin, rows[i][j]);
    }
    if (rowMin > limit) return limit + 1;
  }
  return rows[a.length][b.length];
}

export function matchAnswer(input, answers) {
  const rawKey = String(input).trim().toLocaleLowerCase().replace(/\s+/g, ' ');
  const key = normalize(input);
  if (!key || key.length > 256) return null;

  // Small, curated aliases cover common alternate names and legitimate
  // category wording. Fuzzy matching below applies to every answer automatically.
  const commonAliases = {
    mashedpotatoes: ['mashed', 'mash'],
    frenchfries: ['fries', 'chips'],
    bakedpotato: ['baked', 'jacket potato'],
    athletics: ['track and field', 'track and field athletics', 'running', 'sprinting', 'marathon', 'race walking'],
    artisticgymnastics: ['gymnastics', 'artistic gymnastic'],
    soccer: ['association football'],
    tabletennis: ['ping pong'],
    football: ['american football', 'gridiron'],
  };
  const entries = answers.flatMap(a => [
    a.answer,
    ...(a.aliases || []),
    ...(commonAliases[normalize(a.answer)] || [])
  ].filter(Boolean).map(word => ({ word, a, key: normalize(word) })));

  const literal = entries.find(e => e.word.trim().toLocaleLowerCase().replace(/\s+/g, ' ') === rawKey);
  if (literal) return { ...literal.a, correction: rawKey !== literal.a.answer.trim().toLocaleLowerCase().replace(/\s+/g, ' ') };
  const exact = entries.find(e => e.key === key);
  if (exact) return { ...exact.a, correction: key !== normalize(exact.a.answer) };

  // Be forgiving of ordinary typos without accepting wildly different words.
  // Thresholds scale gently with answer length; short words stay conservative.
  const allowance = key.length < 4 ? 0 : key.length < 8 ? 1 : key.length < 14 ? 2 : 3;
  const candidates = entries
    .map(e => ({ ...e, d: distance(key, e.key, allowance) }))
    .filter(e => e.d <= allowance)
    .sort((a, b) => a.d - b.d);

  // If two different answers are equally plausible, reject instead of guessing.
  if (!candidates.length) return null;
  const best = candidates[0];
  const tied = candidates.filter(e => e.d === best.d && normalize(e.a.answer) !== normalize(best.a.answer));
  if (tied.length) return null;
  return { ...best.a, correction: true };
}

export function shareText(day, results) {
  const score = results.reduce((s, r) => s + r.score, 0);
  return `OpenKrillion #${day} 🦐\n${score}/700 · ${score * 10}m\n${results.map(r => TIERS[r.tier]?.emoji || '⬛').join('')}\nhttps://openkrillion.com`;
}
