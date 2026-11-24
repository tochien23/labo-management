/**
 * Shared dental teeth formatting utilities.
 * Renders teeth numbers with bridges joined by "-" and standalone teeth separated by ", ".
 *
 * Hỗ trợ 2 cấu trúc product_details:
 *  1. Đơn thuần (METAL / NON_METAL):
 *     { teeth_numbers: number[], bridges: [...], shade: string }
 *
 *  2. Hỗn hợp (MIXED) — mảng items:
 *     { items: [{ teeth_numbers, bridges, shade, type }, ...] }
 *
 * Example:
 *   Bridge 42→41→31, standalone 24  → "42-41-31, 24"
 *   Only singles 11, 21, 22          → "11, 21, 22"
 *   MIXED                            → "42-41-31 (KL), 11 (Sứ)"
 */

const ALL_UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const ALL_LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

export interface DentalBridgeInfo {
  from: number;
  to: number;
}

export interface DentalProductGroup {
  teeth_numbers: number[];
  bridges?: DentalBridgeInfo[];
  shade?: string;
  /** 'METAL' | 'NON_METAL' */
  type?: string;
}

/** Chuyển teeth + bridges của 1 nhóm thành chuỗi "42-41-31, 24" */
function formatGroup(
  selectedTeeth: number[],
  bridges: DentalBridgeInfo[],
): string {
  if (selectedTeeth.length === 0) return '';

  if (bridges.length === 0) {
    return [...selectedTeeth].sort((a, b) => a - b).join(', ');
  }

  const processedTeeth = new Set<number>();
  const bridgeSegments: string[] = [];

  bridges.forEach((b) => {
    if (!b || b.from == null || b.to == null) return;

    const isUpper = ALL_UPPER.includes(b.from);
    const arch = isUpper ? ALL_UPPER : ALL_LOWER;
    const idx1 = arch.indexOf(b.from);
    const idx2 = arch.indexOf(b.to);

    let spanTeeth: number[] = [];
    if (idx1 !== -1 && idx2 !== -1) {
      const start = Math.min(idx1, idx2);
      const end = Math.max(idx1, idx2);
      for (let i = start; i <= end; i++) {
        spanTeeth.push(arch[i]);
      }
      if (idx1 > idx2) spanTeeth.reverse();
    } else {
      spanTeeth = [b.from, b.to];
    }

    spanTeeth.forEach((t) => processedTeeth.add(t));
    bridgeSegments.push(spanTeeth.join('-'));
  });

  const singleTeeth = selectedTeeth
    .filter((t) => !processedTeeth.has(t))
    .sort((a, b) => a - b);

  return [...bridgeSegments, ...singleTeeth.map(String)].join(', ');
}

/** Lấy mảng number[] từ rawTeeth field */
function extractTeethArray(raw: any): number[] {
  if (Array.isArray(raw)) return raw.map(Number).filter((n) => !isNaN(n) && n > 0);
  if (typeof raw === 'string') return raw.split(/[\s,]+/).map(Number).filter((n) => !isNaN(n) && n > 0);
  return [];
}

/**
 * Returns a formatted string of teeth, e.g. "42-41-31, 24" where
 * bridge spans are joined with "-" and standalone teeth with ", ".
 *
 * Với đơn MIXED trả về: "42-41-31 (KL), 11 (Sứ)"
 */
export function formatDentalTeeth(details: Record<string, any> | undefined | null): string {
  if (!details) return '';

  // ── Cấu trúc MIXED: items[] ──────────────────────────────────────────
  if (Array.isArray(details.items) && details.items.length > 0) {
    return details.items
      .map((item: DentalProductGroup) => {
        const teeth = extractTeethArray(item.teeth_numbers);
        const bridges: DentalBridgeInfo[] = Array.isArray(item.bridges) ? item.bridges : [];
        const label = formatGroup(teeth, bridges);
        if (!label) return null;
        const typeSuffix =
          item.type === 'METAL' ? ' (KL)' : item.type === 'NON_METAL' ? ' (Sứ)' : '';
        return label + typeSuffix;
      })
      .filter(Boolean)
      .join(' | ');
  }

  // ── Cấu trúc đơn thuần ───────────────────────────────────────────────
  const rawTeeth =
    details.teeth_numbers ??
    details.teeth ??
    (details.tooth !== undefined ? [details.tooth] : []);

  const selectedTeeth = extractTeethArray(rawTeeth);
  if (selectedTeeth.length === 0) return '';

  const bridges: DentalBridgeInfo[] = Array.isArray(details.bridges) ? details.bridges : [];
  return formatGroup(selectedTeeth, bridges);
}

/**
 * Extracts the raw numeric array of ALL selected teeth from product_details.
 * Useful when you need the numbers, not the formatted string.
 * With MIXED orders, flattens all items.
 */
export function extractTeethNumbers(details: Record<string, any> | undefined | null): number[] {
  if (!details) return [];

  if (Array.isArray(details.items) && details.items.length > 0) {
    return details.items.flatMap((item: DentalProductGroup) =>
      extractTeethArray(item.teeth_numbers),
    );
  }

  const rawTeeth =
    details.teeth_numbers ??
    details.teeth ??
    (details.tooth !== undefined ? [details.tooth] : []);
  return extractTeethArray(rawTeeth);
}

/**
 * Trả về tổng số răng trong đơn hàng (kể cả MIXED).
 */
export function countTeeth(details: Record<string, any> | undefined | null): number {
  return extractTeethNumbers(details).length;
}
