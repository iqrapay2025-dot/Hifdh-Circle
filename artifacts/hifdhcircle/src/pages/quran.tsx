import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ChevronDown, ChevronUp, ExternalLink, Flag, Pause, Play, Repeat2, RotateCcw } from 'lucide-react';
import { getGetPassageQueryKey, getGetRecitersQueryKey, getGetSurahPagesQueryKey, useCreateReport, useGetChapters, useGetPassage, useGetReciters, useGetSurahPages } from '@workspace/api-client-react';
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
import { readerPage, readerPagesForAyahRange, READER_PAGE_SIZE, resolveReaderPageRange, validateReaderRange } from '@/lib/reader-range';
import { DEFAULT_RECITER_ID, parseReciterPreference, parseRepeatPreference, RECITER_PREFERENCE_KEY, REPEAT_MODES, REPEAT_PREFERENCE_KEY, shouldRepeatAyah, type RepeatMode } from '@/lib/reader-audio';

export default function Quran() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const qs = new URLSearchParams(search);
  const surah = Math.min(114, Math.max(1, Math.trunc(Number(qs.get('surah'))) || 1));
  const readerUnit: 'ayah' | 'page' = qs.get('unit') === 'page' ? 'page' : 'ayah';
  const requestedStartPage = Math.trunc(Number(qs.get('startPage'))) || 0;
  const requestedEndPage = Math.trunc(Number(qs.get('endPage'))) || 0;

  const { data: chapters, isLoading: chaptersLoading, isError: chaptersError, refetch: refetchChapters } = useGetChapters();
  const chapter = chapters?.find((c) => c.id === surah);
  const from = Math.min(chapter?.versesCount ?? 286, Math.max(1, Math.trunc(Number(qs.get('from'))) || 1));
  const to = Math.min(chapter?.versesCount ?? 286, Math.max(from, Math.trunc(Number(qs.get('to'))) || from + 6));

  const [dSurah, setDSurah] = useState(surah);
  const [dFrom, setDFrom] = useState(String(from));
  const [dTo, setDTo] = useState(String(to));
  const [dUnit, setDUnit] = useState<'ayah' | 'page'>(readerUnit);
  const [dStartPage, setDStartPage] = useState(requestedStartPage ? String(requestedStartPage) : '');
  const [dEndPage, setDEndPage] = useState(requestedEndPage ? String(requestedEndPage) : '');
  const [pageRangeSurah, setPageRangeSurah] = useState<number | null>(
    readerUnit === 'page' && requestedStartPage && requestedEndPage ? surah : null,
  );
  const [selectorOpen, setSelectorOpen] = useState(true);
  const [rangeError, setRangeError] = useState('');
  const {
    data: readerPageData,
    isLoading: readerPagesLoading,
    isError: readerPagesError,
    refetch: refetchReaderPages,
  } = useGetSurahPages({ surah }, {
    query: {
      enabled: readerUnit === 'page',
      queryKey: getGetSurahPagesQueryKey({ surah }),
      staleTime: 6 * 60 * 60 * 1000,
    },
  });
  const {
    data: selectorPageData,
    isLoading: selectorPagesLoading,
    isError: selectorPagesError,
    refetch: refetchSelectorPages,
  } = useGetSurahPages({ surah: dSurah }, {
    query: {
      enabled: selectorOpen && dUnit === 'page',
      queryKey: getGetSurahPagesQueryKey({ surah: dSurah }),
      staleTime: 6 * 60 * 60 * 1000,
    },
  });

  const readerPageRange = readerUnit === 'page' && readerPageData?.surah === surah
    ? (requestedStartPage && requestedEndPage
      ? resolveReaderPageRange(readerPageData.pages, requestedStartPage, requestedEndPage)
      : readerPagesForAyahRange(readerPageData.pages, from, to))
    : null;
  const displayFrom = readerUnit === 'page' ? readerPageRange?.startAyah ?? from : from;
  const displayTo = readerUnit === 'page' ? readerPageRange?.endAyah ?? to : to;
  const range = readerPage(displayFrom, displayTo, Number(qs.get('page')) || 1);
  const readerPageCount = readerPageRange ? readerPageRange.endPage - readerPageRange.startPage + 1 : 0;
  const readerPageIndex = readerPageCount ? Math.min(readerPageCount, Math.max(1, Math.trunc(Number(qs.get('readerPage'))) || 1)) : 0;
  const activeReaderPage = readerUnit === 'page' && readerPageRange && readerPageData?.surah === surah
    ? readerPageData.pages.find((page) => page.page === readerPageRange.startPage + readerPageIndex - 1)
    : undefined;

  useEffect(() => {
    setDSurah(surah);
    setDFrom(String(from));
    setDTo(String(to));
    setDUnit(readerUnit);
    setDStartPage(requestedStartPage ? String(requestedStartPage) : '');
    setDEndPage(requestedEndPage ? String(requestedEndPage) : '');
    setPageRangeSurah(readerUnit === 'page' && requestedStartPage && requestedEndPage ? surah : null);
    setRangeError('');
  }, [surah, from, to, readerUnit, requestedStartPage, requestedEndPage]);

  useEffect(() => {
    if (!selectorOpen || dUnit !== 'page' || selectorPageData?.surah !== dSurah || pageRangeSurah === dSurah) return;
    const requestedRange = resolveReaderPageRange(selectorPageData.pages, Number(dStartPage), Number(dEndPage));
    if (requestedRange) {
      setPageRangeSurah(dSurah);
      return;
    }
    const mappedRange = readerPagesForAyahRange(selectorPageData.pages, Number(dFrom) || 1, Number(dTo) || 1);
    if (!mappedRange) return;
    setDStartPage(String(mappedRange.startPage));
    setDEndPage(String(mappedRange.endPage));
    setPageRangeSurah(dSurah);
  }, [selectorOpen, dUnit, selectorPageData, dSurah, pageRangeSurah, dStartPage, dEndPage, dFrom, dTo]);

  const selectedReaderPageRange = selectorPageData?.surah === dSurah
    ? resolveReaderPageRange(selectorPageData.pages, Number(dStartPage), Number(dEndPage))
    : null;
  const dMax = chapters?.find((c) => c.id === dSurah)?.versesCount ?? 286;
  const dMaxPage = selectorPageData?.surah === dSurah ? selectorPageData.pages.at(-1)?.page : undefined;

  const chooseUnit = (nextUnit: 'ayah' | 'page') => {
    if (nextUnit === dUnit) return;
    if (nextUnit === 'page') {
      setDStartPage('');
      setDEndPage('');
      setPageRangeSurah(null);
    } else if (selectedReaderPageRange) {
      setDFrom(String(selectedReaderPageRange.startAyah));
      setDTo(String(selectedReaderPageRange.endAyah));
    }
    setDUnit(nextUnit);
    setRangeError('');
  };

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

  const params = {
    surah,
    from: readerUnit === 'page' ? activeReaderPage?.startAyah ?? displayFrom : range.from,
    to: readerUnit === 'page' ? activeReaderPage?.endAyah ?? displayTo : range.to,
    reciterId: availableReciter?.id ?? reciterId,
  };
  const { data: passage, isLoading, isError, refetch } = useGetPassage(params, { query: {
    queryKey: getGetPassageQueryKey(params),
    enabled: !!chapter && (readerUnit === 'ayah' || !!activeReaderPage) && (!reciters || recitersLoading || recitersError || !!availableReciter),
  } });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [autoNext, setAutoNext] = useState(true);
  const autoRef = useRef(autoNext);
  autoRef.current = autoNext;
  const versesRef = useRef(passage?.verses ?? []);
  versesRef.current = passage?.verses ?? [];

  useEffect(() => () => { audioRef.current?.pause(); }, []);
  useEffect(() => {
    audioRef.current?.pause();
    setPlaying(null);
    setCurrent(null);
    completedPlaysRef.current = 0;
  }, [surah, params.from, params.to, range.page, readerUnit, readerPageRange?.startPage, readerPageRange?.endPage, readerPageIndex, reciterId]);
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
    if (dUnit === 'page') {
      if (selectorPagesLoading || selectorPagesError || !selectorPageData) {
        setRangeError('Mushaf page numbers are not available yet. Try loading them again.');
        return;
      }
      const selected = resolveReaderPageRange(selectorPageData.pages, Number(dStartPage), Number(dEndPage));
      if (!selected) {
        setRangeError(`Choose a page range from ${selectorPageData.pages[0]?.page ?? 1} to ${dMaxPage ?? 'the last page'} within this Surah.`);
        return;
      }
      setLocation(`/quran?surah=${dSurah}&unit=page&startPage=${selected.startPage}&endPage=${selected.endPage}`);
      setSelectorOpen(false);
      return;
    }
    const error = validateReaderRange(dFrom, dTo, max);
    setRangeError(error);
    if (error) return;
    setLocation(`/quran?surah=${dSurah}&from=${Number(dFrom)}&to=${Number(dTo)}`);
    setSelectorOpen(false);
  };

  const changePage = (page: number) => {
    setLocation(`/quran?surah=${surah}&from=${from}&to=${to}&page=${page}`);
    requestAnimationFrame(() => document.getElementById('reader-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const changeMushafPage = (pageIndex: number) => {
    if (!readerPageRange || pageIndex < 1 || pageIndex > readerPageCount) return;
    setLocation(`/quran?surah=${surah}&unit=page&startPage=${readerPageRange.startPage}&endPage=${readerPageRange.endPage}&readerPage=${pageIndex}`);
    requestAnimationFrame(() => document.getElementById('reader-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const pagination = readerUnit === 'ayah' && range.pages > 1 ? (
    <nav aria-label="Passage pages" className="my-5 flex flex-wrap items-center justify-between gap-3">
      <Button variant="outline" disabled={range.page <= 1} onClick={() => changePage(range.page - 1)} data-testid="button-reader-previous">Previous ayahs</Button>
      <span className="text-sm text-muted-foreground" aria-live="polite">{range.page} / {range.pages} · Ayahs {range.from}–{range.to}</span>
      <Button variant="outline" disabled={range.page >= range.pages} onClick={() => changePage(range.page + 1)} data-testid="button-reader-next">Next ayahs</Button>
    </nav>
  ) : null;
  const mushafPagination = readerUnit === 'page' && readerPageRange && readerPageCount > 1 ? (
    <nav aria-label="Mushaf page navigation" className="my-5 flex flex-wrap items-center justify-between gap-3">
      <Button variant="outline" disabled={readerPageIndex <= 1} onClick={() => changeMushafPage(readerPageIndex - 1)} data-testid="button-reader-previous-mushaf-page">Previous page</Button>
      <span className="text-sm text-muted-foreground" aria-live="polite">
        Mushaf page {activeReaderPage?.page ?? readerPageRange.startPage} · {readerPageIndex} / {readerPageCount}
      </span>
      <Button variant="outline" disabled={readerPageIndex >= readerPageCount} onClick={() => changeMushafPage(readerPageIndex + 1)} data-testid="button-reader-next-mushaf-page">Next page</Button>
    </nav>
  ) : null;
  const renderVerse = (v: NonNullable<typeof passage>['verses'][number]) => {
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
  };

  return (
    <div>
      <PageHeader
        eyebrow="Reader"
        title={chapter ? chapter.name : 'Quran reader'}
        sub={chapter
          ? readerUnit === 'page'
            ? `${chapter.revelation} · Mushaf page ${activeReaderPage?.page ?? '…'} of ${readerPageCount || '…'} · ayahs ${params.from}–${params.to}`
            : `${chapter.revelation} · ${chapter.versesCount} ayahs · showing ${params.from}–${params.to}`
          : 'Choose a surah and a range to read and listen.'}
      />

      <div className="mb-6 rounded-2xl border border-card-border bg-card p-4" data-testid="reader-selector">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">
            {chapter?.name ?? 'Choose a passage'} · {readerUnit === 'page'
              ? `Mushaf page ${activeReaderPage?.page ?? '…'} of ${readerPageCount || '…'}`
              : `Ayahs ${from}–${to}`}
          </p>
          <Button type="button" variant="ghost" size="sm" aria-expanded={selectorOpen} aria-controls="reader-passage-form" onClick={() => setSelectorOpen(!selectorOpen)} data-testid="button-toggle-reader-selector">
            {selectorOpen ? <>Hide controls <ChevronUp className="ml-2 h-4 w-4" /></> : <>Change passage <ChevronDown className="ml-2 h-4 w-4" /></>}
          </Button>
        </div>
        {selectorOpen && <form id="reader-passage-form" className="mt-4" onSubmit={(e) => { e.preventDefault(); apply(); }} noValidate>
        <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[2fr_1.3fr_1fr_1fr_auto]">
          <div className="col-span-2 space-y-1 sm:col-span-1">
            <Label htmlFor="r-surah" className="text-xs">Surah</Label>
            <select id="r-surah" className={selectClass} value={dSurah} disabled={!chapters} onChange={(e) => {
              const id = Number(e.target.value);
              setDSurah(id);
              setDFrom('1');
              setDTo(String(Math.min(7, chapters?.find((c) => c.id === id)?.versesCount ?? 7)));
              setDStartPage('');
              setDEndPage('');
              setPageRangeSurah(null);
              setRangeError('');
            }} data-testid="select-reader-surah">
              {(chapters ?? [{ id: surah, name: `Surah ${surah}`, versesCount: 0 }]).map((c) => <option key={c.id} value={c.id}>{c.id}. {c.name}</option>)}
            </select>
          </div>
          <div className="col-span-2 space-y-1 sm:col-span-1">
            <Label className="text-xs">Read by</Label>
            <div role="group" aria-label="Reader range unit" className="grid grid-cols-2 rounded-xl border border-input p-1">
              <Button type="button" variant={dUnit === 'ayah' ? 'default' : 'ghost'} size="sm" aria-pressed={dUnit === 'ayah'} onClick={() => chooseUnit('ayah')} data-testid="button-reader-unit-ayah">Ayahs</Button>
              <Button type="button" variant={dUnit === 'page' ? 'default' : 'ghost'} size="sm" aria-pressed={dUnit === 'page'} onClick={() => chooseUnit('page')} data-testid="button-reader-unit-page">Mushaf pages</Button>
            </div>
          </div>
          {dUnit === 'ayah' ? (
            <>
              <div className="space-y-1">
                <Label htmlFor="r-from" className="text-xs">From ayah</Label>
                <Input id="r-from" type="number" inputMode="numeric" step={1} min={1} max={dMax} value={dFrom} onChange={(e) => { setDFrom(e.target.value); setRangeError(''); }} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'reader-range-error' : undefined} data-testid="input-reader-from" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="r-to" className="text-xs">To ayah</Label>
                <Input id="r-to" type="number" inputMode="numeric" step={1} min={Number(dFrom) || 1} max={dMax} value={dTo} onChange={(e) => { setDTo(e.target.value); setRangeError(''); }} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'reader-range-error' : undefined} data-testid="input-reader-to" />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <Label htmlFor="r-from-page" className="text-xs">From page</Label>
                <Input id="r-from-page" type="number" inputMode="numeric" step={1} min={selectorPageData?.pages[0]?.page ?? 1} max={dMaxPage ?? 604} value={dStartPage} onChange={(e) => { setDStartPage(e.target.value); setPageRangeSurah(dSurah); setRangeError(''); }} disabled={!selectorPageData || selectorPageData.surah !== dSurah} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'reader-range-error' : undefined} data-testid="input-reader-from-page" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="r-to-page" className="text-xs">To page</Label>
                <Input id="r-to-page" type="number" inputMode="numeric" step={1} min={Number(dStartPage) || 1} max={dMaxPage ?? 604} value={dEndPage} onChange={(e) => { setDEndPage(e.target.value); setPageRangeSurah(dSurah); setRangeError(''); }} disabled={!selectorPageData || selectorPageData.surah !== dSurah} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'reader-range-error' : undefined} data-testid="input-reader-to-page" />
              </div>
            </>
          )}
          <Button type="submit" className="press col-span-2 sm:col-span-1" disabled={!chapters || (dUnit === 'page' && (!selectorPageData || selectorPagesLoading || selectorPagesError))} data-testid="button-reader-load">Show passage</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {dUnit === 'page' ? (
            <>
              <Button type="button" variant="outline" size="sm" disabled={!dMaxPage || !selectorPageData} onClick={() => { setDEndPage(String(dMaxPage)); setPageRangeSurah(dSurah); setRangeError(''); }} data-testid="button-reader-to-end">To end of Surah · page {dMaxPage ?? '…'}</Button>
              <span className="text-xs text-muted-foreground">Page numbers follow the Madani Mushaf. Only this Surah’s verses are shown.</span>
              {selectorPagesLoading && <span role="status" className="text-xs text-muted-foreground">Loading page numbers…</span>}
              {selectorPagesError && <span role="alert" className="text-xs text-destructive">Page numbers could not load. <button type="button" className="font-semibold underline" onClick={() => void refetchSelectorPages()}>Try again</button></span>}
              {selectedReaderPageRange && <span className="text-xs text-muted-foreground">Ayahs {selectedReaderPageRange.startAyah}–{selectedReaderPageRange.endAyah} in this Surah</span>}
            </>
          ) : (
            <>
              <Button type="button" variant="outline" size="sm" disabled={!chapters} onClick={() => { setDTo(String(dMax)); setRangeError(''); }} data-testid="button-reader-to-end">To end of Surah · {dMax}</Button>
              <span className="text-xs text-muted-foreground">Type any Ayah number from 1 to {dMax}.</span>
            </>
          )}
        </div>
        {dUnit === 'page' && selectorPageData && !selectedReaderPageRange && !selectorPagesLoading && !selectorPagesError && (dStartPage || dEndPage) && (
          <p className="mt-3 text-sm text-destructive">Choose a valid page range from {selectorPageData.pages[0]?.page ?? 1} to {dMaxPage ?? 'the last page'}.</p>
        )}
        {rangeError && <p id="reader-range-error" role="alert" className="mt-3 text-sm text-destructive">{rangeError}</p>}
        </form>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{readerUnit === 'page' ? 'Verses are grouped by Madani Mushaf page.' : `Long passages are split into pages of ${READER_PAGE_SIZE} ayahs.`}</span>
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} className="accent-[hsl(var(--primary))]" data-testid="checkbox-autoplay" /> Continue to next ayah{readerUnit === 'page' ? ' on this page' : ''}</label>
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
      {chaptersLoading || isLoading || (readerUnit === 'page' && readerPagesLoading) || (!recitersLoading && !recitersError && !availableReciter) ? (
        <BrandLoader label="Loading Quran text" />
      ) : chaptersError ? (
        <ErrorState onRetry={() => refetchChapters()} message="The surah list could not be loaded. Please try again." />
      ) : readerUnit === 'page' && readerPagesError ? (
        <ErrorState onRetry={() => void refetchReaderPages()} message="Madani Mushaf page numbers could not be loaded. Please try again." />
      ) : readerUnit === 'page' && !readerPageRange ? (
        <div className="rounded-2xl border border-card-border bg-card p-6 text-center" role="alert" data-testid="reader-page-range-error">
          <p className="font-medium">This page range is not available for the selected Surah.</p>
          <Button type="button" variant="outline" className="mt-4" onClick={() => setSelectorOpen(true)} data-testid="button-reader-correct-page-range">Choose pages</Button>
        </div>
      ) : isError || !passage ? (
        <ErrorState onRetry={() => refetch()} message="The passage could not be fetched from the source." />
      ) : (
        <>
          {readerUnit === 'page' ? mushafPagination : pagination}
          {readerUnit === 'page' && activeReaderPage ? (
            <section className="rounded-2xl border border-card-border bg-card/60 p-4 md:p-6" aria-label={`Madani Mushaf page ${activeReaderPage.page}`} data-testid={`reader-mushaf-page-${activeReaderPage.page}`}>
              <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <h2 className="font-display text-lg">Madani Mushaf page {activeReaderPage.page}</h2>
                <span className="text-sm text-muted-foreground">{chapter?.name} · Ayahs {params.from}–{params.to}</span>
              </header>
              <ol className="space-y-4">{passage.verses.map(renderVerse)}</ol>
            </section>
          ) : readerUnit === 'ayah' ? (
            <ol className="space-y-4">{passage.verses.map(renderVerse)}</ol>
          ) : null}
          {passage.verses.length === 0 && <p className="text-center text-muted-foreground">No verses returned for this range.</p>}
          {readerUnit === 'page' ? mushafPagination : pagination}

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
