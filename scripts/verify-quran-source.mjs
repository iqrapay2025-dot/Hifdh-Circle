import assert from "node:assert/strict";

// Read-only integration check. Never stores or prints the retrieved source text.
const base = process.env.APP_CHECK_ORIGIN || "http://localhost:80";
let session = "";
let nonce = "";
async function rpc(method, params) {
  const response = await fetch("https://mcp.quran.ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(session ? { "Mcp-Session-Id": session } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: crypto.randomUUID(), method, params }),
    signal: AbortSignal.timeout(30000),
  });
  assert.ok(response.ok, `Source returned ${response.status}`);
  session = response.headers.get("mcp-session-id") || session;
  const text = await response.text();
  const line = text.split("\n").find(value => value.startsWith("data: "));
  const payload = JSON.parse(line ? line.slice(6) : text);
  assert.ok(!payload.error, "Source RPC failed");
  return payload.result;
}
await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "HifdhCircle-QA", version: "1.0" } });
const rules = await rpc("tools/call", { name: "fetch_grounding_rules", arguments: {} });
nonce = rules.content.map(c => c.text || "").join("\n").match(/GROUNDING_NONCE:\s*([a-zA-Z0-9-]+)/)?.[1];
assert.ok(nonce, "Source grounding verification failed");
let audioUrl;
for (const [surah, from, to] of [[1, 1, 7], [2, 251, 286], [9, 1, 3], [67, 1, 3], [112, 1, 4]]) {
  const source = await rpc("tools/call", { name: "fetch_quran", arguments: { ayahs: `${surah}:${from}-${to}`, editions: "ar-uthmani-hafs", grounding_nonce: nonce } });
  assert.ok(!source.isError, "Source passage could not be retrieved");
  const original = source.structuredContent ?? JSON.parse(source.content.find(c => c.type === "text").text);
  const response = await fetch(`${base}/api/quran/passage?surah=${surah}&from=${from}&to=${to}`, { signal: AbortSignal.timeout(90000) });
  assert.equal(response.status, 200, `App failed for ${surah}:${from}-${to}`);
  const passage = await response.json();
  assert.equal(passage.script, "ar-uthmani-hafs");
  const expected = original.results["ar-uthmani-hafs"].map(v => ({ key: v.ayah, text: v.text }));
  assert.equal(expected.length, to - from + 1);
  assert.deepEqual(passage.verses.map(v => ({ key: v.key, text: v.text })), expected);
  audioUrl ||= passage.verses.find(v => v.audioUrl)?.audioUrl;
  console.log(`PASS ${surah}:${from}-${to}: ${expected.length} exact Arabic texts and ordered references; source-provided opening preserved.`);
}
assert.ok(audioUrl, "No recitation resource returned");
const audio = await fetch(audioUrl, { method: "HEAD", signal: AbortSignal.timeout(20000) });
assert.ok(audio.ok && audio.headers.get("content-type")?.startsWith("audio/"), "Recitation resource is unavailable");
console.log("PASS provider-mapped recitation URL returned a valid audio content type.");
const invalid = await fetch(`${base}/api/quran/passage?surah=67&from=30&to=31`);
assert.equal(invalid.status, 400);
console.log("PASS out-of-range Ayah request rejected without substituted content.");
