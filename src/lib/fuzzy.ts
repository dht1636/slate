/** Lightweight subsequence fuzzy scorer — no dependency. */

export interface FuzzyHit<T> {
  item: T;
  score: number;
}

/**
 * Score how well `query` matches `text`.
 * Higher is better. Returns -1 for no match.
 * Prefers earlier matches and contiguous runs.
 */
export function fuzzyScore(text: string, query: string): number {
  const t = text.toLowerCase();
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  if (t === q) return 10_000;
  if (t.startsWith(q)) return 5_000 + (100 - Math.min(q.length, 100));

  let ti = 0;
  let score = 0;
  let streak = 0;
  let first = -1;
  for (let qi = 0; qi < q.length; qi++) {
    const ch = q[qi];
    let found = -1;
    for (let j = ti; j < t.length; j++) {
      if (t[j] === ch) {
        found = j;
        break;
      }
    }
    if (found === -1) return -1;
    if (first === -1) first = found;
    if (found === ti) {
      streak++;
      score += 15 + streak * 4;
    } else {
      streak = 1;
      score += 8;
    }
    // Word-boundary bonus
    if (found === 0 || /[\s\-_/]/.test(t[found - 1] ?? "")) score += 12;
    ti = found + 1;
  }
  score -= first * 2;
  score -= Math.max(0, t.length - q.length);
  return score;
}

export function fuzzyFilter<T>(
  items: T[],
  query: string,
  getText: (item: T) => string,
  limit = 40,
): FuzzyHit<T>[] {
  const q = query.trim();
  const scored: FuzzyHit<T>[] = [];
  for (const item of items) {
    const score = fuzzyScore(getText(item), q);
    if (score >= 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
