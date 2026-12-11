export const READER_PAGE_SIZE = 50;

export type ReaderPageBoundary = { page: number; startAyah: number; endAyah: number };

export function resolveReaderPageRange(pages: ReaderPageBoundary[], startPage: number, endPage: number) {
  const selected = pages.filter((page) => page.page >= startPage && page.page <= endPage);
  if (
    !Number.isInteger(startPage) ||
    !Number.isInteger(endPage) ||
    startPage < 1 ||
    endPage < startPage ||
    selected.length !== endPage - startPage + 1 ||
    selected[0]?.page !== startPage ||
    selected.at(-1)?.page !== endPage
  ) return null;
  return {
    startPage,
    endPage,
    startAyah: selected[0].startAyah,
    endAyah: selected.at(-1)!.endAyah,
  };
}

export function readerPagesForAyahRange(pages: ReaderPageBoundary[], startAyah: number, endAyah: number) {
  if (!Number.isInteger(startAyah) || !Number.isInteger(endAyah) || startAyah < 1 || endAyah < startAyah) return null;
  const selected = pages.filter((page) => page.endAyah >= startAyah && page.startAyah <= endAyah);
  if (!selected.length) return null;
  return resolveReaderPageRange(pages, selected[0].page, selected.at(-1)!.page);
}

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
