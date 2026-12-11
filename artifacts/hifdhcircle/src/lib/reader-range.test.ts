import { test } from "node:test";
import assert from "node:assert/strict";
import { readerPage, readerPagesForAyahRange, resolveReaderPageRange, validateReaderRange } from "./reader-range.ts";

test("to end of a long surah reaches its final ayah without dropping verses", () => {
  const chunks = Array.from({ length: 6 }, (_, i) => readerPage(1, 286, i + 1));
  const ayahs = chunks.flatMap(p => Array.from({ length: p.to - p.from + 1 }, (_, i) => p.from + i));
  assert.deepEqual(ayahs, Array.from({ length: 286 }, (_, i) => i + 1));
  assert.equal(chunks[5]!.to, 286);
});
test("custom starting ayah and page bounds are preserved", () => {
  assert.deepEqual(readerPage(200, 286, 2), { page: 2, pages: 2, from: 250, to: 286 });
  assert.equal(readerPage(1, 7, 90).to, 7);
  assert.equal(readerPage(1, 286, -1).page, 1);
});
test("typed inputs allow validation without silently changing requested numbers", () => {
  assert.equal(validateReaderRange("200", "286", 286), "");
  assert.equal(validateReaderRange("7", "7", 7), "");
  for (const [from, to] of [["", "7"], ["1", ""], ["0", "7"], ["5", "3"], ["1.5", "7"], ["1", "8"]]) {
    assert.notEqual(validateReaderRange(from!, to!, 7), "");
  }
});

const surahPages = [
  { page: 2, startAyah: 1, endAyah: 5 },
  { page: 3, startAyah: 6, endAyah: 16 },
  { page: 4, startAyah: 17, endAyah: 24 },
];

test("Mushaf page selection resolves to exact source Ayah boundaries", () => {
  assert.deepEqual(resolveReaderPageRange(surahPages, 3, 4), {
    startPage: 3,
    endPage: 4,
    startAyah: 6,
    endAyah: 24,
  });
});

test("Ayah selections map to every Mushaf page they intersect", () => {
  assert.deepEqual(readerPagesForAyahRange(surahPages, 5, 17), {
    startPage: 2,
    endPage: 4,
    startAyah: 1,
    endAyah: 24,
  });
});

test("page reader rejects incomplete or reversed page selections", () => {
  assert.equal(resolveReaderPageRange(surahPages, 2, 4)?.startAyah, 1);
  assert.equal(resolveReaderPageRange(surahPages, 3, 2), null);
  assert.equal(resolveReaderPageRange(surahPages, 1, 2), null);
});
