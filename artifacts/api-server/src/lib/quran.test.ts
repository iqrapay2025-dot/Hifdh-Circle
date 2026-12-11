import { test } from "node:test";
import assert from "node:assert/strict";
import { groupChapterPages, resolvePageRange } from "./quran-pages.ts";

test("Quran.com page metadata groups consecutive ayahs by verified Mushaf page", () => {
  const result = groupChapterPages(2, 4, [
    { verse_key: "2:1", page_number: 2 },
    { verse_key: "2:2", page_number: 2 },
    { verse_key: "2:3", page_number: 3 },
    { verse_key: "2:4", page_number: 3 },
  ]);
  assert.deepEqual(result, {
    surah: 2,
    pages: [
      { page: 2, startAyah: 1, endAyah: 2 },
      { page: 3, startAyah: 3, endAyah: 4 },
    ],
  });
  assert.deepEqual(resolvePageRange(result.pages, 2, 3), { startAyah: 1, endAyah: 4 });
});

test("page metadata rejects missing, out-of-order or invalid verse records", () => {
  assert.throws(() => groupChapterPages(2, 2, [{ verse_key: "2:1", page_number: 2 }]), /incomplete/);
  assert.throws(() => groupChapterPages(2, 2, [
    { verse_key: "2:2", page_number: 2 },
    { verse_key: "2:1", page_number: 2 },
  ]), /failed verification/);
  assert.throws(() => groupChapterPages(2, 1, [{ verse_key: "2:1", page_number: 605 }]), /failed verification/);
});

test("page selection resolves only complete page boundaries within the Surah", () => {
  const pages = [
    { page: 2, startAyah: 1, endAyah: 2 },
    { page: 3, startAyah: 3, endAyah: 4 },
  ];
  assert.throws(() => resolvePageRange(pages, 1, 3), /valid page range/);
  assert.throws(() => resolvePageRange(pages, 3, 2), /valid page range/);
});
