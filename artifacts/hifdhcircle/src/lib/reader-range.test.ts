import { test } from "node:test";
import assert from "node:assert/strict";
import { readerPage, validateReaderRange } from "./reader-range.ts";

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
