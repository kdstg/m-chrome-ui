/**
 * Pure Zero-Dependency Fuzzy & Subsequence Matching Engine
 */

export interface FuzzyMatchResult {
  matched: boolean;
  score: number;
  indices: number[];
}

export interface RankedOption<T> {
  item: T;
  score: number;
  indices: number[];
}

function isWordBoundary(target: string, index: number): boolean {
  if (index <= 0) return true;
  const prev = target[index - 1];
  const curr = target[index];
  if (/[\s\-_./:]/.test(prev)) return true;
  // CamelCase boundary (e.g. "TypeScript" -> S)
  if (/[a-z]/.test(prev) && /[A-Z]/.test(curr)) return true;
  return false;
}

/**
 * Matches `query` against `target` using exact -> prefix -> contiguous substring -> ordered subsequence ranking.
 */
export function fuzzyMatch(query: string, target: string): FuzzyMatchResult {
  const trimmed = query.trim();
  if (!trimmed) {
    return { matched: true, score: 0, indices: [] };
  }

  const q = trimmed.toLowerCase();
  const t = target.toLowerCase();

  if (q.length > t.length) {
    return { matched: false, score: 0, indices: [] };
  }

  // 1. Exact match
  if (t === q) {
    const indices = Array.from({ length: q.length }, (_, i) => i);
    return { matched: true, score: 1000, indices };
  }

  // 2. Prefix match
  if (t.startsWith(q)) {
    const indices = Array.from({ length: q.length }, (_, i) => i);
    const lengthBonus = Math.max(0, 50 - (t.length - q.length));
    return { matched: true, score: 500 + lengthBonus, indices };
  }

  // 3. Contiguous substring match
  const subIdx = t.indexOf(q);
  if (subIdx !== -1) {
    const indices = Array.from({ length: q.length }, (_, i) => subIdx + i);
    const boundaryBonus = isWordBoundary(target, subIdx) ? 80 : 0;
    const score = 250 + boundaryBonus - subIdx * 0.5;
    return { matched: true, score, indices };
  }

  // 4. Ordered subsequence match
  const indices: number[] = [];
  let qi = 0;
  let score = 0;
  let prevMatchIdx = -1;

  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      indices.push(ti);
      score += 10;

      if (prevMatchIdx !== -1) {
        const gap = ti - prevMatchIdx - 1;
        if (gap === 0) {
          score += 25;
        } else {
          score -= Math.min(20, gap * 2);
        }
      }

      if (isWordBoundary(target, ti)) {
        score += 40;
      }

      prevMatchIdx = ti;
      qi++;
    }
  }

  if (qi < q.length) {
    return { matched: false, score: 0, indices: [] };
  }

  return { matched: true, score, indices };
}

/**
 * Filters and ranks `items` by fuzzy score against `getText(item)` and optional `getKeywords(item)`.
 */
export function filterAndRankOptions<T>(
  items: readonly T[],
  query: string,
  getText: (item: T) => string,
  getKeywords?: (item: T) => string[] | undefined
): RankedOption<T>[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return items.map((item) => ({ item, score: 0, indices: [] }));
  }

  const ranked: Array<RankedOption<T> & { origIndex: number }> = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const primary = fuzzyMatch(trimmed, getText(item));

    if (primary.matched) {
      ranked.push({
        item,
        score: primary.score,
        indices: primary.indices,
        origIndex: i,
      });
      continue;
    }

    if (getKeywords) {
      const keywords = getKeywords(item);
      if (keywords && keywords.length > 0) {
        let bestKwScore = -Infinity;
        let kwMatched = false;
        for (const kw of keywords) {
          const kwRes = fuzzyMatch(trimmed, kw);
          if (kwRes.matched && kwRes.score > bestKwScore) {
            kwMatched = true;
            bestKwScore = kwRes.score;
          }
        }
        if (kwMatched) {
          ranked.push({
            item,
            score: bestKwScore * 0.6,
            indices: [],
            origIndex: i,
          });
        }
      }
    }
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.origIndex - b.origIndex;
  });

  return ranked.map(({ item, score, indices }) => ({ item, score, indices }));
}
