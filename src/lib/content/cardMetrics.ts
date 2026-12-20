// Deterministic layout metrics for Bulletuin cards: estimated weight decides
// when a card spans the grid and when its body can split into two columns.

// A card at or above this weight gets a full row.
export const SPAN_MIN_WEIGHT = 8;
// Multiplier over the median weight that also earns a full row.
const SPAN_MEDIAN_RATIO = 1.5;
// A card needs at least this much content before a two-column split is useful.
export const BALANCE_MIN_WEIGHT = 8;
// Each side of a split must keep at least this share of the total weight.
export const MIN_COLUMN_SHARE = 0.3;

// Estimates wrapped lines for rendered HTML at a roughly 60ch measure.
export const estimateWeight = (html: string): number => {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const lines = Math.ceil(text.length / 60);
  const listItems = (html.match(/<li\b/g) ?? []).length;
  const tableRows = (html.match(/<tr\b/g) ?? []).length;
  const headings = (html.match(/<h[1-6]\b/g) ?? []).length;
  const codeLines = Array.from(
    html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g),
  ).reduce((total, [, code]) => total + code.split("\n").length, 0);

  return lines + listItems + tableRows + headings + codeLines;
};

// Flags content that needs the full row to stay readable.
export const hasWideBlock = (html: string): boolean =>
  /<(pre|table)\b/.test(html);

// Returns the middle weight, or 0 for an empty set.
export const getMedian = (values: number[]): number => {
  if (!values.length) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};

// Decides whether a card should span the full grid row.
export const decideSpan = (
  weight: number,
  median: number,
  wideBlock: boolean,
): boolean =>
  wideBlock ||
  (weight >= SPAN_MIN_WEIGHT &&
    weight >= Math.max(1, median) * SPAN_MEDIAN_RATIO);

// Splits rendered HTML into top-level blocks so a card body can balance them.
export const splitTopLevelBlocks = (html: string): string[] => {
  const blocks: string[] = [];
  const tags =
    /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g;
  let depth = 0;
  let start = 0;
  let match: RegExpExecArray | null;

  while ((match = tags.exec(html))) {
    const [tag, name, selfClosing] = match;
    if (tag.startsWith("<!--")) continue;

    if (tag.startsWith("</")) {
      depth = Math.max(0, depth - 1);
      if (depth === 0) {
        blocks.push(html.slice(start, tags.lastIndex));
        start = tags.lastIndex;
      }
      continue;
    }

    const isVoid =
      /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i.test(
        name,
      );
    if (selfClosing || isVoid) {
      if (depth === 0) {
        blocks.push(html.slice(start, tags.lastIndex));
        start = tags.lastIndex;
      }
      continue;
    }

    depth++;
  }

  const rest = html.slice(start);
  if (rest.trim()) blocks.push(rest);

  return blocks.map((block) => block.trim()).filter(Boolean);
};

// Returns the split index for a balanced two-column body, or null when the
// card should stay single column. Order is preserved and no block is split.
export const decideColumnSplit = (
  weights: number[],
  spans: boolean,
): number | null => {
  if (!spans || weights.length < 2) return null;

  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total < BALANCE_MIN_WEIGHT) return null;

  let bestIndex = -1;
  let bestDelta = Number.POSITIVE_INFINITY;
  let prefix = 0;

  for (let index = 1; index < weights.length; index++) {
    prefix += weights[index - 1];
    const delta = Math.abs(prefix - (total - prefix));
    if (delta < bestDelta) {
      bestDelta = delta;
      bestIndex = index;
    }
  }

  if (bestIndex < 1) return null;

  const left = weights.slice(0, bestIndex).reduce((sum, w) => sum + w, 0);
  const right = total - left;
  if (left < total * MIN_COLUMN_SHARE || right < total * MIN_COLUMN_SHARE) {
    return null;
  }

  return bestIndex;
};
