export const READER_PAGE_SIZE = 50;

export function readerPage(from: number, to: number, requestedPage = 1) {
  const pages = Math.max(1, Math.ceil((to - from + 1) / READER_PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.trunc(requestedPage) || 1));
  const start = from + (page - 1) * READER_PAGE_SIZE;
  return { page, pages, from: start, to: Math.min(to, start + READER_PAGE_SIZE - 1) };
}

export function validateReaderRange(from: string, to: string, max: number) {
  const start = Number(from);
  const end = Number(to);
  if (!from.trim() || !to.trim() || !Number.isInteger(start) || !Number.isInteger(end)) {
    return "Enter a whole Ayah number in both fields.";
  }
  if (start < 1 || end < 1 || start > max || end > max) return `Ayah numbers must be between 1 and ${max}.`;
  if (end < start) return "The To Ayah must be the same as or after the From Ayah.";
  return "";
}
