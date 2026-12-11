import type { Chapter, Passage, Reciter, SurahPages } from "@workspace/api-zod";
import { GetChaptersResponse, GetRecitersResponse, GetSurahPagesResponse } from "@workspace/api-zod";
import { groupChapterPages, resolvePageRange } from "./quran-pages";
export { groupChapterPages, resolvePageRange } from "./quran-pages";

type RpcResult = { isError?: boolean; structuredContent?: Record<string, any>; content?: { type: string; text?: string }[] };
let session = "";
let nonce = "";
let ready: Promise<void> | undefined;
let chapters: Chapter[] | undefined;
let chaptersExpiresAt = 0;
let reciters: Reciter[] | undefined;
let recitersExpiresAt = 0;
const pageMaps = new Map<number, { data: SurahPages; expiresAt: number }>();
export const DEFAULT_RECITER_ID = 7;

async function rpc(method: string, params: object): Promise<any> {
  const response = await fetch("https://mcp.quran.ai", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(session ? { "Mcp-Session-Id": session } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", id: crypto.randomUUID(), method, params }),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) {
    if (response.status === 404) { session = ""; ready = undefined; }
    const error = new Error("Quran source temporarily unavailable");
    const retryAfter = Number(response.headers.get("retry-after"));
    if (Number.isFinite(retryAfter) && retryAfter > 0) Object.assign(error, { retryAfterMs: Math.min(retryAfter * 1000, 10000) });
    throw error;
  }
  const id = response.headers.get("mcp-session-id");
  if (id) session = id;
  const text = await response.text();
  const line = text.split("\n").find(x => x.startsWith("data: "));
  const payload = JSON.parse(line ? line.slice(6) : text);
  if (payload.error) throw new Error("Quran source request failed");
  return payload.result;
}

async function initialize() {
  await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "HifdhCircle", version: "1.0" } });
  const rules: RpcResult = await rpc("tools/call", { name: "fetch_grounding_rules", arguments: {} });
  const text = rules.content?.map(x => x.text || "").join("\n") || "";
  nonce = text.match(/GROUNDING_NONCE:\s*([a-zA-Z0-9-]+)/)?.[1] || "";
  if (!nonce) throw new Error("Could not verify source grounding rules");
}

async function call(name: string, args: object): Promise<Record<string, any>> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      ready ??= initialize().catch(err => { ready = undefined; throw err; });
      await ready;
      const result: RpcResult = await rpc("tools/call", { name, arguments: { ...args, grounding_nonce: nonce } });
      if (result.isError) throw new Error("Quran source could not retrieve this passage");
      if (result.structuredContent) return result.structuredContent;
      const text = result.content?.find(x => x.type === "text")?.text;
      if (!text) throw new Error("No verified source text available");
      return JSON.parse(text);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const transient = /temporarily unavailable|could not retrieve|request failed|fetch failed|timeout|abort/i.test(message);
      if (!transient || attempt === 2) throw error;
      const retryAfterMs = typeof error === "object" && error !== null && "retryAfterMs" in error && typeof error.retryAfterMs === "number" ? error.retryAfterMs : 1000 * (attempt + 1);
      await new Promise(resolve => setTimeout(resolve, retryAfterMs));
    }
  }
  throw new Error("Quran source temporarily unavailable");
}

export async function getChapters(): Promise<Chapter[]> {
  if (chapters && Date.now() < chaptersExpiresAt) return chapters;
  const response = await fetch("https://qul.tarteel.ai/api/v1/chapters", {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Chapter metadata unavailable");
  const data = await response.json() as { chapters: any[] };
  if (!Array.isArray(data.chapters) || data.chapters.length !== 114) throw new Error("Invalid chapter metadata");
  const validated = GetChaptersResponse.parse(data.chapters.map((c: any) => ({ id: c.id, name: c.name_simple, arabicName: c.name_arabic, versesCount: c.verses_count, revelation: c.revelation_place })));
  if (validated.some((c, i) => c.id !== i + 1 || c.versesCount < 1 || !c.name || !c.arabicName)) throw new Error("Invalid chapter metadata");
  chapters = validated;
  chaptersExpiresAt = Date.now() + 60 * 60 * 1000;
  return chapters!;
}

export async function getSurahPages(surah: number): Promise<SurahPages> {
  const cached = pageMaps.get(surah);
  if (cached && Date.now() < cached.expiresAt) return cached.data;

  const chapter = (await getChapters()).find(item => item.id === surah);
  if (!chapter) throw new Error("Select an existing Surah");
  const response = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${surah}?fields=page_number&per_page=300`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Mushaf page metadata unavailable");
  const data = await response.json() as { verses?: { verse_key: unknown; page_number: unknown }[] };
  const validated = GetSurahPagesResponse.parse(groupChapterPages(surah, chapter.versesCount, data.verses ?? []));
  pageMaps.set(surah, { data: validated, expiresAt: Date.now() + 6 * 60 * 60 * 1000 });
  return validated;
}

export async function getReciters(): Promise<Reciter[]> {
  if (reciters && Date.now() < recitersExpiresAt) return reciters;
  const response = await fetch("https://api.quran.com/api/v4/resources/recitations?language=en", {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Reciter list unavailable");
  const data = await response.json() as { recitations?: any[] };
  if (!Array.isArray(data.recitations) || !data.recitations.length) throw new Error("Invalid reciter list");
  const validated = GetRecitersResponse.parse(data.recitations.map((item: any) => ({
    id: item.id,
    name: item.translated_name?.name || item.reciter_name,
    style: typeof item.style === "string" ? item.style : null,
  })));
  if (new Set(validated.map(item => item.id)).size !== validated.length) throw new Error("Duplicate reciter identifiers");
  reciters = validated;
  recitersExpiresAt = Date.now() + 6 * 60 * 60 * 1000;
  return reciters;
}

export async function validateRange(surah: number, from: number, to: number) {
  const chapter = (await getChapters()).find(c => c.id === surah);
  if (!chapter || from < 1 || to < from || to > chapter.versesCount) throw new Error("Select an existing Surah and valid Ayah range");
  return chapter;
}

export async function getPassage(surah: number, from: number, to: number, reciterId = DEFAULT_RECITER_ID): Promise<Passage> {
  await validateRange(surah, from, to);
  if (to - from > 49) throw new Error("Load at most 50 Ayat at a time");
  let selectedReciter: Reciter | undefined;
  let audioUnavailable = false;
  try {
    const availableReciters = await getReciters();
    selectedReciter = availableReciters.find(reciter => reciter.id === reciterId);
    if (!selectedReciter) throw new Error("Select a reciter from the available list");
  } catch (error) {
    if (error instanceof Error && error.message === "Select a reciter from the available list") throw error;
    audioUnavailable = true;
  }
  const ayahs = `${surah}:${from}-${to}`;
  // Deliberately no persistent caching or redistribution of source text.
  const arabic = await call("fetch_quran", { ayahs, editions: "ar-uthmani-hafs" });
  const translated = await call("fetch_translation", { ayahs, editions: "en-abdel-haleem" }).catch(() => null);
  let audio: any[] = [];
  if (selectedReciter) {
    try {
      const response = await fetch(`https://api.quran.com/api/v4/recitations/${reciterId}/by_chapter/${surah}?per_page=300`, { signal: AbortSignal.timeout(12000) });
      if (response.ok) audio = ((await response.json()) as { audio_files?: any[] }).audio_files || [];
      else audioUnavailable = true;
    } catch {
      audioUnavailable = true; // Text remains readable; never replace missing audio with another reciter.
    }
  }
  const rows = arabic.results?.["ar-uthmani-hafs"];
  if (!Array.isArray(rows) || rows.length !== to - from + 1) throw new Error("Source returned an incomplete passage. Please choose a shorter range.");
  return {
    source: `quran.ai · Quran Foundation / Quran.com · English: M. A. S. Abdel Haleem · Reciter: ${audioUnavailable ? "audio unavailable for selected reciter" : selectedReciter?.name ?? "unavailable"}`,
    script: "ar-uthmani-hafs",
    verses: rows.map((row: any, i: number) => {
      const key = `${surah}:${from + i}`;
      if (row.ayah !== key || typeof row.text !== "string" || !row.text) throw new Error("Source passage could not be verified");
      const url = audio.find(a => a.verse_key === key)?.url || "";
      return { key, text: row.text, translation: translated?.results?.["en-abdel-haleem"]?.find((v: any) => v.ayah === key)?.text || "", audioUrl: url ? new URL(url, "https://verses.quran.com/").href : "" };
    }),
  };
}
