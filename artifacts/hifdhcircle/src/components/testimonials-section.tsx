import { useEffect, useRef, useState } from 'react';
import { Quote } from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel';
import { Button } from '@/components/ui/button';
import { MapPin } from 'lucide-react';
import { TESTIMONIALS } from '@/data/testimonials';

const AUTO_ADVANCE_MS = 8_000;
const INTERACTION_PAUSE_MS = 10_000;

export function TestimonialsSection() {
  const [api, setApi] = useState<CarouselApi>();
  const [selectedSnap, setSelectedSnap] = useState(0);
  const [snapCount, setSnapCount] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const interactionTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!api) return;

    const syncCarouselState = () => {
      setSelectedSnap(api.selectedScrollSnap());
      setSnapCount(api.scrollSnapList().length);
    };

    syncCarouselState();
    api.on('select', syncCarouselState);
    api.on('reInit', syncCarouselState);
    return () => {
      api.off('select', syncCarouselState);
      api.off('reInit', syncCarouselState);
    };
  }, [api]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setPrefersReducedMotion(mediaQuery.matches);
    syncPreference();
    mediaQuery.addEventListener('change', syncPreference);
    return () => mediaQuery.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => () => {
    if (interactionTimer.current !== null) window.clearTimeout(interactionTimer.current);
  }, []);

  const pauseAfterInteraction = () => {
    setInteractionPaused(true);
    if (interactionTimer.current !== null) window.clearTimeout(interactionTimer.current);
    interactionTimer.current = window.setTimeout(() => {
      setInteractionPaused(false);
      interactionTimer.current = null;
    }, INTERACTION_PAUSE_MS);
  };

  const autoplayPaused = isHovered || hasFocus || interactionPaused || prefersReducedMotion;

  useEffect(() => {
    if (!api || autoplayPaused || snapCount < 2) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') api.scrollNext();
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [api, autoplayPaused, snapCount]);

  return (
    <section id="testimonials" className="mx-auto w-full min-w-0 max-w-7xl overflow-x-clip px-5 py-20 md:px-10 md:py-28" aria-labelledby="testimonials-title">
      <Carousel
        setApi={setApi}
        opts={{ align: 'start', loop: true }}
        aria-label="Testimonials from HifdhCircle testers"
        aria-describedby="testimonial-carousel-help"
        className="w-full min-w-0 max-w-full overflow-x-clip"
        data-testid="carousel-testimonials"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocusCapture={() => setHasFocus(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHasFocus(false);
        }}
        onPointerDownCapture={pauseAfterInteraction}
      >
        <div className="flex min-w-0 flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-[hsl(var(--forest)/0.2)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[hsl(var(--forest-2))]">
              <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--lime))]" aria-hidden="true" />
              Early feedback
            </span>
            <h2 id="testimonials-title" className="mt-5 font-display text-4xl font-semibold tracking-tight md:text-5xl">
              What people are saying
            </h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              First impressions from people exploring HifdhCircle. We&rsquo;ll keep adding feedback as we hear more.
            </p>
          </div>
          <div className="flex shrink-0 gap-2 self-start sm:self-auto">
            <CarouselPrevious
              className="static h-10 w-10 translate-y-0"
              aria-label="Previous testimonials"
              data-testid="button-previous-testimonial"
            />
            <CarouselNext
              className="static h-10 w-10 translate-y-0"
              aria-label="Next testimonials"
              data-testid="button-next-testimonial"
            />
          </div>
        </div>

        <CarouselContent className="mt-8 ml-0">
          {TESTIMONIALS.map((testimonial, index) => (
            <CarouselItem key={testimonial.id} className="min-w-0 basis-full pl-0" data-testid={`slide-testimonial-${index + 1}`}>
              <blockquote className="relative mx-auto flex min-h-[320px] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-[hsl(var(--cream)/0.12)] bg-[hsl(var(--forest))] p-7 text-[hsl(var(--cream))] shadow-lg md:min-h-[350px] md:p-12">
                <span className="absolute inset-y-8 left-0 w-1.5 rounded-r-full bg-[hsl(var(--lime))]" aria-hidden="true" />
                <div className="flex items-center justify-between gap-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--cream)/0.65)]">Early tester feedback</p>
                  <Quote className="h-9 w-9 shrink-0 text-[hsl(var(--lime))]" aria-hidden="true" />
                </div>
                <p className="mt-8 min-w-0 flex-1 break-words font-display text-2xl leading-snug md:text-4xl">
                  &ldquo;{testimonial.quote}&rdquo;
                </p>
                <footer className="mt-8 flex min-w-0 flex-wrap items-center gap-3 border-t border-[hsl(var(--cream)/0.16)] pt-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[hsl(var(--lime))] font-display text-sm font-bold text-[hsl(var(--forest))]" aria-hidden="true">
                    {testimonial.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <cite className="block break-words text-sm font-semibold not-italic" data-testid={`text-testimonial-name-${index + 1}`}>
                      {testimonial.name}
                    </cite>
                    <span className="mt-1 flex items-center gap-1 text-xs text-[hsl(var(--cream)/0.68)]" data-testid={`text-testimonial-location-${index + 1}`}>
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />{testimonial.location}
                    </span>
                  </div>
                </footer>
              </blockquote>
            </CarouselItem>
          ))}
        </CarouselContent>

        {snapCount > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2" aria-label="Choose testimonial slide">
            {Array.from({ length: snapCount }, (_, index) => (
              <Button
                key={index}
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Go to testimonial slide ${index + 1}`}
                aria-current={selectedSnap === index ? 'true' : undefined}
                onClick={() => api?.scrollTo(index)}
                className={`h-8 w-8 rounded-full p-0 ${selectedSnap === index ? 'bg-[hsl(var(--forest))] text-[hsl(var(--cream))]' : 'bg-muted text-muted-foreground'}`}
                data-testid={`button-testimonial-dot-${index + 1}`}
              >
                <span className={`h-2 w-2 rounded-full ${selectedSnap === index ? 'bg-[hsl(var(--lime))]' : 'bg-current'}`} aria-hidden="true" />
              </Button>
            ))}
          </div>
        )}
      </Carousel>
      <p id="testimonial-carousel-help" className="sr-only">
        Testimonials change every eight seconds. Hover, focus, or interact to pause. Use the arrows or slide buttons to choose a testimonial.
      </p>
    </section>
  );
}
