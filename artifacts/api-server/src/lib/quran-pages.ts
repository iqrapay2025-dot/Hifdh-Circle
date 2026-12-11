export type PageBoundary = { page: number; startAyah: number; endAyah: number };
export type SurahPagesData = { surah: number; pages: PageBoundary[] };

export function groupChapterPages(surah: number, verseCount: number, verses: { verse_key: unknown; page_number: unknown }[]): SurahPagesData {
  if (!Array.isArray(verses) || verses.length !== verseCount || verseCount < 1) {
    throw new Error("Page metadata is incomplete");
  }
  const pages: PageBoundary[] = [];
  let previousPage = 0;
  for (const [index, verse] of verses.entries()) {
    const expectedKey = `${surah}:${index + 1}`;
    const page = verse.page_number;
    if (
      verse.verse_key !== expectedKey ||
      !Number.isInteger(page) ||
      Number(page) < 1 ||
      Number(page) > 604 ||
      Number(page) < previousPage
    ) {
      throw new Error("Page metadata failed verification");
    }
    const pageNumber = Number(page);
    const last = pages.at(-1);
    if (last?.page === pageNumber) last.endAyah = index + 1;
    else pages.push({ page: pageNumber, startAyah: index + 1, endAyah: index + 1 });
    previousPage = pageNumber;
  }
  return { surah, pages };
}

export function resolvePageRange(pages: PageBoundary[], startPage: number, endPage: number) {
  const selected = pages.filter(page => page.page >= startPage && page.page <= endPage);
  if (
    !Number.isInteger(startPage) ||
    !Number.isInteger(endPage) ||
    startPage < 1 ||
    endPage < startPage ||
    selected.length !== endPage - startPage + 1 ||
    selected[0]?.page !== startPage ||
    selected.at(-1)?.page !== endPage
  ) {
    throw new Error("Choose a valid page range within this Surah");
  }
  return {
    startAyah: selected[0].startAyah,
    endAyah: selected.at(-1)!.endAyah,
  };
}
