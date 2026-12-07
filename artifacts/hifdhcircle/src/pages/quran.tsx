import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ChevronDown, ChevronUp, ExternalLink, Flag, Pause, Play, Repeat2, RotateCcw } from 'lucide-react';
import { getGetPassageQueryKey, getGetRecitersQueryKey, useCreateReport, useGetChapters, useGetPassage, useGetReciters } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BrandLoader, ErrorState, PageHeader } from '@/components/brand';
import { selectClass } from '@/components/plan-dialog';
import { useToast } from '@/hooks/use-toast';
import { errorMessage } from '@/lib/hifdh';
import { cn } from '@/lib/utils';
import { readerPage, READER_PAGE_SIZE, validateReaderRange } from '@/lib/reader-range';
import { DEFAULT_RECITER_ID, parseReciterPreference, parseRepeatPreference, RECITER_PREFERENCE_KEY, REPEAT_MODES, REPEAT_PREFERENCE_KEY, shouldRepeatAyah, type RepeatMode } from '@/lib/reader-audio';

export default function Quran() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const qs = new URLSearchParams(search);
  const surah = Math.min(114, Math.max(1, Math.trunc(Number(qs.get('surah'))) || 1));

  const { data: chapters, isLoading: chaptersLoading, isError: chaptersError, refetch: refetchChapters } = useGetChapters();
  const chapter = chapters?.find((c) => c.id === surah);
  const from = Math.min(chapter?.versesCount ?? 286, Math.max(1, Math.trunc(Number(qs.get('from'))) || 1));
  const to = Math.min(chapter?.versesCount ?? 286, Math.max(from, Math.trunc(Number(qs.get('to'))) || from + 6));
  const range = readerPage(from, to, Number(qs.get('page')) || 1);

  const [dSurah, setDSurah] = useState(surah);
  const [dFrom, setDFrom] = useState(String(from));
  const [dTo, setDTo] = useState(String(to));
  const [selectorOpen, setSelectorOpen] = useState(true);
  const [rangeError, setRangeError] = useState('');
  useEffect(() => { setDSurah(surah); setDFrom(String(from)); setDTo(String(to)); setRangeError(''); }, [surah, from, to]);

  const [reciterId, setReciterId] = useState(() => {
    try { return parseReciterPreference(localStorage.getItem(RECITER_PREFERENCE_KEY)); } catch { return DEFAULT_RECITER_ID; }
  });
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(() => {
    try { return parseRepeatPreference(localStorage.getItem(REPEAT_PREFERENCE_KEY)); } catch { return 'once'; }
  });
  const repeatModeRef = useRef(repeatMode);
  repeatModeRef.current = repeatMode;
  const completedPlaysRef = useRef(0);
  const { data: reciters, isLoading: recitersLoading, isError: recitersError, refetch: refetchReciters } = useGetReciters({
    query: { queryKey: getGetRecitersQueryKey(), staleTime: 6 * 60 * 60 * 1000 },
  });
  const selectedReciter = reciters?.find((reciter) => reciter.id === reciterId);
  const availableReciter = selectedReciter ?? reciters?.find((reciter) => reciter.id === DEFAULT_RECITER_ID) ?? reciters?.[0];
  const [reciterNotice, setReciterNotice] = useState('');
  useEffect(() => {
    if (!reciters?.length || selectedReciter || !availableReciter) return;
    setReciterId(availableReciter.id);
    setReciterNotice(`Your saved reciter is no longer available. Switched to ${availableReciter.name}.`);
  }, [reciters, selectedReciter, availableReciter]);

  const params = { surah, from: range.from, to: range.to, reciterId: availableReciter?.id ?? reciterId };
  const { data: passage, isLoading, isError, refetch } = useGetPassage(params, { query: { queryKey: getGetPassageQueryKey(params), enabled: !!chapter && (!reciters || recitersLoading || recitersError || !!availableReciter) } });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [autoNext, setAutoNext] = useState(true);
  const autoRef = useRef(autoNext);
  autoRef.current = autoNext;
  const versesRef = useRef(passage?.verses ?? []);
  versesRef.current = passage?.verses ?? [];

  useEffect(() => () => { audioRef.current?.pause(); }, []);
  useEffect(() => { audioRef.current?.pause(); setPlaying(null); setCurrent(null); completedPlaysRef.current = 0; }, [surah, from, to, range.page, reciterId]);
  useEffect(() => {
    try { localStorage.setItem(RECITER_PREFERENCE_KEY, String(reciterId)); } catch { /* Audio still works when storage is blocked. */ }
  }, [reciterId]);
  useEffect(() => {
    try { localStorage.setItem(REPEAT_PREFERENCE_KEY, repeatMode); } catch { /* The control remains usable for this visit. */ }
  }, [repeatMode]);

  const playVerse = (key: string, url: string, restart = false) => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => {
        const list = versesRef.current;
        const audio = audioRef.current;
        const key = audio?.dataset.key;
        const idx = list.findIndex((v) => v.key === key);
        if (key && shouldRepeatAyah(repeatModeRef.current, completedPlaysRef.current)) {
          completedPlaysRef.current += 1;
          startVerse(key, audio?.src ?? list[idx]?.audioUrl ?? '', true);
          return;
        }
        const nxt = list[idx + 1];
        if (autoRef.current && nxt?.audioUrl) startVerse(nxt.key, nxt.audioUrl);
        else setPlaying(null);
      };
      audioRef.current.onerror = () => { completedPlaysRef.current = 0; setPlaying(null); toast({ title: 'Audio unavailable', description: 'This recitation could not be loaded.', variant: 'destructive' }); };
    }
    const a = audioRef.current;
    if (a.dataset.key === key && !restart) {
      if (a.paused) { void a.play(); setPlaying(key); } else { a.pause(); setPlaying(null); }
      return;
    }
    startVerse(key, url);
  };
  const startVerse = (key: string, url: string, preserveRepeatCount = false) => {
    const a = audioRef.current!;
    if (!preserveRepeatCount) completedPlaysRef.current = 1;
    a.src = url;
    a.dataset.key = key;
    a.currentTime = 0;
    void a.play().catch(() => setPlaying(null));
    setPlaying(key);
    setCurrent(key);
  };

  const { toast } = useToast();
  const report = useCreateReport();
  const [reportOpen, setReportOpen] = useState(false);
  const [reportRef, setReportRef] = useState('');
  const [reportMsg, setReportMsg] = useState('');

  const apply = () => {
    const max = chapters?.find((c) => c.id === dSurah)?.versesCount;
    if (!max) return;
    const error = validateReaderRange(dFrom, dTo, max);
    setRangeError(error);
    if (error) return;
    setLocation(`/quran?surah=${dSurah}&from=${Number(dFrom)}&to=${Number(dTo)}`);
    setSelectorOpen(false);
  };

  const dMax = chapters?.find((c) => c.id === dSurah)?.versesCount ?? 286;
  const changePage = (page: number) => {
    setLocation(`/quran?surah=${surah}&from=${from}&to=${to}&page=${page}`);
    requestAnimationFrame(() => document.getElementById('reader-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const pagination = range.pages > 1 ? (
    <nav aria-label="Passage pages" className="my-5 flex flex-wrap items-center justify-between gap-3">
      <Button variant="outline" disabled={range.page <= 1} onClick={() => changePage(range.page - 1)} data-testid="button-reader-previous">Previous ayahs</Button>
      <span className="text-sm text-muted-foreground" aria-live="polite">{range.page} / {range.pages} · Ayahs {range.from}–{range.to}</span>
      <Button variant="outline" disabled={range.page >= range.pages} onClick={() => changePage(range.page + 1)} data-testid="button-reader-next">Next ayahs</Button>
    </nav>
  ) : null;

  return (
    <div>
      <PageHeader eyebrow="Reader" title={chapter ? chapter.name : 'Quran reader'} sub={chapter ? `${chapter.revelation} · ${chapter.versesCount} ayahs · showing ${params.from}–${params.to}` : 'Choose a surah and a range to read and listen.'} />

      <div className="mb-6 rounded-2xl border border-card-border bg-card p-4" data-testid="reader-selector">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">{chapter?.name ?? 'Choose a passage'} · Ayahs {from}–{to}</p>
          <Button type="button" variant="ghost" size="sm" aria-expanded={selectorOpen} aria-controls="reader-passage-form" onClick={() => setSelectorOpen(!selectorOpen)} data-testid="button-toggle-reader-selector">
            {selectorOpen ? <>Hide controls <ChevronUp className="ml-2 h-4 w-4" /></> : <>Change passage <ChevronDown className="ml-2 h-4 w-4" /></>}
          </Button>
        </div>
        {selectorOpen && <form id="reader-passage-form" className="mt-4" onSubmit={(e) => { e.preventDefault(); apply(); }} noValidate>
        <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <div className="col-span-2 space-y-1 sm:col-span-1">
            <Label htmlFor="r-surah" className="text-xs">Surah</Label>
            <select id="r-surah" className={selectClass} value={dSurah} disabled={!chapters} onChange={(e) => { const id = Number(e.target.value); setDSurah(id); setDFrom('1'); setDTo(String(Math.min(7, chapters?.find((c) => c.id === id)?.versesCount ?? 7))); setRangeError(''); }} data-testid="select-reader-surah">
              {(chapters ?? [{ id: surah, name: `Surah ${surah}`, versesCount: 0 }]).map((c) => <option key={c.id} value={c.id}>{c.id}. {c.name}</option>)}
            </select></div>
          <div className="space-y-1"><Label htmlFor="r-from" className="text-xs">From ayah</Label><Input id="r-from" type="number" inputMode="numeric" step={1} min={1} max={dMax} value={dFrom} onChange={(e) => { setDFrom(e.target.value); setRangeError(''); }} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'reader-range-error' : undefined} data-testid="input-reader-from" /></div>
          <div className="space-y-1"><Label htmlFor="r-to" className="text-xs">To ayah</Label><Input id="r-to" type="number" inputMode="numeric" step={1} min={Number(dFrom) || 1} max={dMax} value={dTo} onChange={(e) => { setDTo(e.target.value); setRangeError(''); }} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'reader-range-error' : undefined} data-testid="input-reader-to" /></div>
          <Button type="submit" className="press col-span-2 sm:col-span-1" disabled={!chapters} data-testid="button-reader-load">Show passage</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" size="sm" disabled={!chapters} onClick={() => { setDTo(String(dMax)); setRangeError(''); }} data-testid="button-reader-to-end">To end of surah · {dMax}</Button>
          <span className="text-xs text-muted-foreground">Type any ayah number from 1 to {dMax}.</span>
        </div>
        {rangeError && <p id="reader-range-error" role="alert" className="mt-3 text-sm text-destructive">{rangeError}</p>}
        </form>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Long passages are split into pages of {READER_PAGE_SIZE} ayahs.</span>
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} className="accent-[hsl(var(--primary))]" data-testid="checkbox-autoplay" /> Continue to next ayah</label>
        </div>
      </div>

      <section aria-label="Audio preferences" className="mb-6 grid gap-4 rounded-2xl border border-card-border bg-card p-4 sm:grid-cols-2" data-testid="reader-audio-preferences">
        <div className="space-y-1.5">
          <Label htmlFor="reader-reciter">Reciter</Label>
          <select
            id="reader-reciter"
            className={selectClass}
            value={availableReciter?.id ?? reciterId}
            disabled={recitersLoading || !reciters?.length}
            onChange={(event) => {
              const nextId = Number(event.target.value);
              if (!Number.isInteger(nextId) || nextId <= 0) return;
              audioRef.current?.pause();
              setPlaying(null);
              setCurrent(null);
              completedPlaysRef.current = 0;
              setReciterNotice('');
              setReciterId(nextId);
            }}
            data-testid="select-reader-reciter"
          >
            {recitersLoading && <option value={reciterId}>Loading reciters…</option>}
            {reciters?.map((reciter) => (
              <option key={reciter.id} value={reciter.id}>{reciter.name}{reciter.style ? ` · ${reciter.style}` : ''}</option>
            ))}
          </select>
          {recitersError ? (
            <p className="text-xs text-destructive" role="alert">
              Reciter choices couldn’t load. <button type="button" className="font-semibold underline" onClick={() => void refetchReciters()}>Try again</button>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">{reciterNotice || (availableReciter ? `Audio by ${availableReciter.name}${availableReciter.style ? ` · ${availableReciter.style}` : ''}. Your choice is saved on this device.` : 'Choose a Quran.com reciter for verse-by-verse audio.')}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reader-repeat"><Repeat2 className="mr-1.5 inline h-4 w-4" />Ayah playback</Label>
          <select id="reader-repeat" className={selectClass} value={repeatMode} onChange={(event) => setRepeatMode(event.target.value as RepeatMode)} data-testid="select-reader-repeat">
            {REPEAT_MODES.map((mode) => (
              <option key={mode} value={mode}>{mode === 'once' ? 'Play once' : mode === 'twice' ? 'Play twice' : mode === 'thrice' ? 'Play 3 times' : 'Repeat until stopped'}</option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">Repeat each played ayah before moving on. Pause anytime to stop.</p>
        </div>
      </section>

      <section id="reader-content" className="scroll-mt-20 md:scroll-mt-4" aria-label="Quran passage">
      {chaptersLoading || isLoading || (!recitersLoading && !recitersError && !availableReciter) ? (
        <BrandLoader label="Loading Quran text" />
      ) : chaptersError ? (
        <ErrorState onRetry={() => refetchChapters()} message="The surah list could not be loaded. Please try again." />
      ) : isError || !passage ? (
        <ErrorState onRetry={() => refetch()} message="The passage could not be fetched from the source." />
      ) : (
        <>
          {pagination}
          <ol className="space-y-4">
            {passage.verses.map((v) => {
              const isPlaying = playing === v.key;
              return (
                <li key={v.key} className={cn('rounded-2xl border bg-card p-5 transition-colors md:p-7', current === v.key ? 'border-[hsl(var(--dawn))] bg-[hsl(var(--dawn-soft)/0.25)]' : 'border-card-border')} data-testid={`verse-${v.key}`}>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full border border-[hsl(var(--dawn)/0.5)] font-mono text-xs">{v.key.split(':')[1] ?? v.key}</span>
                    <div className="flex items-center gap-1">
                      {v.audioUrl && (
                        <>
                          <button onClick={() => playVerse(v.key, v.audioUrl)} className={cn('press grid h-10 w-10 place-items-center rounded-full', isPlaying ? 'bg-[hsl(var(--dawn))] text-[hsl(var(--ink))]' : 'bg-primary text-primary-foreground')} aria-label={isPlaying ? 'Pause' : 'Play'} data-testid={`button-play-${v.key}`}>
                            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                          </button>
                          <button onClick={() => playVerse(v.key, v.audioUrl, true)} className="press grid h-10 w-10 place-items-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Replay" data-testid={`button-replay-${v.key}`}><RotateCcw className="h-4 w-4" /></button>
                        </>
                      )}
                      <button onClick={() => { setReportRef(v.key); setReportMsg(''); setReportOpen(true); }} className="press grid h-10 w-10 place-items-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Report an issue" data-testid={`button-report-${v.key}`}><Flag className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <p dir="rtl" lang="ar" className="select-text font-arabic text-[1.9rem] leading-[2.3] text-foreground md:text-[2.2rem]">{v.text}</p>
                  {v.translation && <p className="mt-4 border-t border-border pt-4 leading-relaxed text-muted-foreground">{v.translation}</p>}
                </li>
              );
            })}
          </ol>
          {passage.verses.length === 0 && <p className="text-center text-muted-foreground">No verses returned for this range.</p>}
          {pagination}

          <aside className="mt-10 rounded-2xl border border-border bg-secondary/50 p-6 text-sm" data-testid="text-source-attribution">
            <p className="font-display text-lg">Source and credits</p>
            <p className="mt-2 text-muted-foreground">
              Text provided by <strong className="text-foreground">{passage.source || 'quran.ai'}</strong>{passage.script ? <> ({passage.script} script)</> : null}, fetched through our server with Quran Foundation data, and shown exactly as returned. It is read-only here.
              English translation: M. A. S. Abdel Haleem.
            </p>
            <p className="mt-2 text-muted-foreground">Surah names and verse counts are provided by the Quranic Universal Library (QUL) API. Arabic verses and translations come from quran.ai; audio comes from Quran Foundation.
              <a href="https://qul.tarteel.ai/" target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-1 font-semibold text-primary hover:underline" data-testid="link-qul-reader">QUL <ExternalLink className="h-3 w-3" /></a></p>
            <Button variant="outline" size="sm" className="press mt-4" onClick={() => { setReportRef(`${surah}:${params.from}-${params.to}`); setReportMsg(''); setReportOpen(true); }} data-testid="button-report-passage"><Flag className="mr-1.5 h-3.5 w-3.5" /> Report an issue with this passage</Button>
          </aside>
        </>
      )}
      </section>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-medium">Report an issue</DialogTitle>
            <DialogDescription>Describe what looks wrong with the text, translation or audio. Reports are reviewed against the source.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label htmlFor="rep-ref">Reference</Label><Input id="rep-ref" value={reportRef} maxLength={100} onChange={(e) => setReportRef(e.target.value)} data-testid="input-report-reference" /></div>
            <div className="space-y-1"><Label htmlFor="rep-msg">What did you notice?</Label><Textarea id="rep-msg" value={reportMsg} maxLength={2000} onChange={(e) => setReportMsg(e.target.value)} placeholder="At least a few words" data-testid="input-report-message" /></div>
            <Button className="press w-full" disabled={reportMsg.trim().length < 5 || !reportRef.trim() || report.isPending}
              onClick={() => report.mutate({ data: { reference: reportRef.trim(), message: reportMsg.trim() } }, {
                onSuccess: () => { setReportOpen(false); toast({ title: 'Report sent', description: 'Thank you for helping keep the text accurate.' }); },
                onError: (e) => toast({ title: 'Report not sent', description: errorMessage(e), variant: 'destructive' }),
              })} data-testid="button-submit-report">{report.isPending ? 'Sending...' : 'Send report'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
