/** Normalize OCR product labels into stable matching keys. */
export function normalizeProductName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[0-9]+(?:[.,][0-9]+)?\s*(?:kg|g|l|ml|ltr|litre|litres|pcs?|pack|packs)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
