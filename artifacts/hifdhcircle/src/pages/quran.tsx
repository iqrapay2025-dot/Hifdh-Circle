import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ExternalLink, Flag, Pause, Play, RotateCcw } from 'lucide-react';
import { getGetPassageQueryKey, useCreateReport, useGetChapters, useGetPassage } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ErrorState, PageHeader, SkeletonBlock } from '@/components/brand';
import { selectClass } from '@/components/plan-dialog';
import { useToast } from '@/hooks/use-toast';
import { errorMessage } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

const MAX_SPAN = 50;

export default function Quran() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const qs = new URLSearchParams(search);
  const surah = Math.min(114, Math.max(1, Number(qs.get('surah')) || 1));
  const from = Math.max(1, Number(qs.get('from')) || 1);
  const to = Math.max(from, Number(qs.get('to')) || from + 6);

  const { data: chapters } = useGetChapters();
  const chapter = chapters?.find((c) => c.id === surah);

  const [dSurah, setDSurah] = useState(surah);
  const [dFrom, setDFrom] = useState(from);
  const [dTo, setDTo] = useState(to);
  useEffect(() => { setDSurah(surah); setDFrom(from); setDTo(to); }, [surah, from, to]);

  const params = { surah, from, to: chapter ? Math.min(to, chapter.versesCount) : to };
  const { data: passage, isLoading, isError, refetch } = useGetPassage(params, { query: { queryKey: getGetPassageQueryKey(params) } });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [autoNext, setAutoNext] = useState(true);
  const autoRef = useRef(autoNext);
  autoRef.current = autoNext;
  const versesRef = useRef(passage?.verses ?? []);
  versesRef.current = passage?.verses ?? [];

  useEffect(() => () => { audioRef.current?.pause(); }, []);
  useEffect(() => { audioRef.current?.pause(); setPlaying(null); setCurrent(null); }, [surah, from, to]);

  const playVerse = (key: string, url: string, restart = false) => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => {
        const list = versesRef.current;
        const idx = list.findIndex((v) => v.key === audioRef.current?.dataset.key);
        const nxt = list[idx + 1];
        if (autoRef.current && nxt?.audioUrl) startVerse(nxt.key, nxt.audioUrl);
        else setPlaying(null);
      };
      audioRef.current.onerror = () => { setPlaying(null); toast({ title: 'Audio unavailable', description: 'This recitation could not be loaded.', variant: 'destructive' }); };
    }
    const a = audioRef.current;
    if (a.dataset.key === key && !restart) {
      if (a.paused) { void a.play(); setPlaying(key); } else { a.pause(); setPlaying(null); }
      return;
    }
    startVerse(key, url);
  };
  const startVerse = (key: string, url: string) => {
    const a = audioRef.current!;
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
    const max = chapters?.find((c) => c.id === dSurah)?.versesCount ?? 286;
    const f = Math.min(Math.max(1, dFrom), max);
    const t = Math.min(Math.max(f, dTo), max, f + MAX_SPAN - 1);
    setLocation(`/quran?surah=${dSurah}&from=${f}&to=${t}`);
  };

  const dMax = chapters?.find((c) => c.id === dSurah)?.versesCount ?? 286;

  return (
    <div>
      <PageHeader eyebrow="Reader" title={chapter ? chapter.name : 'Quran reader'} sub={chapter ? `${chapter.revelation} · ${chapter.versesCount} ayahs · showing ${from}–${params.to}` : 'Choose a surah and a range to read and listen.'} />

      <div className="sticky top-16 z-20 mb-8 rounded-2xl border border-card-border bg-card/90 p-4 shadow-sm backdrop-blur md:top-4">
        <div className="grid items-end gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <div className="space-y-1"><Label htmlFor="r-surah" className="text-xs">Surah</Label>
            <select id="r-surah" className={selectClass} value={dSurah} onChange={(e) => { const id = Number(e.target.value); setDSurah(id); setDFrom(1); setDTo(Math.min(7, chapters?.find((c) => c.id === id)?.versesCount ?? 7)); }} data-testid="select-reader-surah">
              {(chapters ?? [{ id: surah, name: `Surah ${surah}`, versesCount: 0 }]).map((c) => <option key={c.id} value={c.id}>{c.id}. {c.name}</option>)}
            </select></div>
          <div className="space-y-1"><Label htmlFor="r-from" className="text-xs">From</Label><Input id="r-from" type="number" min={1} max={dMax} value={dFrom} onChange={(e) => setDFrom(Number(e.target.value))} data-testid="input-reader-from" /></div>
          <div className="space-y-1"><Label htmlFor="r-to" className="text-xs">To</Label><Input id="r-to" type="number" min={dFrom} max={dMax} value={dTo} onChange={(e) => setDTo(Number(e.target.value))} data-testid="input-reader-to" /></div>
          <Button className="press" onClick={apply} data-testid="button-reader-load">Show</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Up to {MAX_SPAN} ayahs at a time.</span>
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} className="accent-[hsl(var(--primary))]" data-testid="checkbox-autoplay" /> Continue to next ayah</label>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <SkeletonBlock key={i} className="h-40" />)}</div>
      ) : isError || !passage ? (
        <ErrorState onRetry={() => refetch()} message="The passage could not be fetched from the source." />
      ) : (
        <>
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

          <aside className="mt-10 rounded-2xl border border-border bg-secondary/50 p-6 text-sm" data-testid="text-source-attribution">
            <p className="font-display text-lg">Source and credits</p>
            <p className="mt-2 text-muted-foreground">
              Text provided by <strong className="text-foreground">{passage.source || 'quran.ai'}</strong>{passage.script ? <> ({passage.script} script)</> : null}, fetched through our server with Quran Foundation data, and shown exactly as returned. It is read-only here.
              English translation: M. A. S. Abdel Haleem. Recitation: Mishary Rashid Alafasy.
            </p>
            <p className="mt-2 text-muted-foreground">Surah names and verse counts are provided by the Quranic Universal Library (QUL) API. Arabic verses and translations come from quran.ai; audio comes from Quran Foundation.
              <a href="https://qul.tarteel.ai/" target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-1 font-semibold text-primary hover:underline" data-testid="link-qul-reader">QUL <ExternalLink className="h-3 w-3" /></a></p>
            <Button variant="outline" size="sm" className="press mt-4" onClick={() => { setReportRef(`${surah}:${from}-${params.to}`); setReportMsg(''); setReportOpen(true); }} data-testid="button-report-passage"><Flag className="mr-1.5 h-3.5 w-3.5" /> Report an issue with this passage</Button>
          </aside>
        </>
      )}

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
