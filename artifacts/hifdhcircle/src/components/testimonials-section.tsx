import { useEffect, useState } from 'react';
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
import { TESTIMONIALS } from '@/data/testimonials';

export function TestimonialsSection() {
  const [api, setApi] = useState<CarouselApi>();
  const [selectedSnap, setSelectedSnap] = useState(0);
  const [snapCount, setSnapCount] = useState(0);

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

  return (
    <section className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28" aria-labelledby="testimonials-title">
      <Carousel
        setApi={setApi}
        opts={{ align: 'start', loop: true }}
        aria-label="Testimonials from HifdhCircle testers"
      >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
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
        <div className="flex gap-2 self-start sm:self-auto">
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

        <CarouselContent className="mt-8 -ml-4" data-testid="carousel-testimonials">
          {TESTIMONIALS.map((testimonial, index) => (
            <CarouselItem key={testimonial.id} className="pl-4 md:basis-1/2" data-testid={`slide-testimonial-${index + 1}`}>
              <blockquote className="flex h-full min-h-[260px] flex-col rounded-[2rem] border border-border bg-card p-6 shadow-sm md:p-8">
                <Quote className="h-8 w-8 text-[hsl(var(--forest-2))]" aria-hidden="true" />
                <p className="mt-6 flex-1 font-display text-xl leading-relaxed text-foreground md:text-2xl">
                  &ldquo;{testimonial.quote}&rdquo;
                </p>
                <footer className="mt-8 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border pt-5 text-sm">
                  <cite className="not-italic font-semibold text-foreground" data-testid={`text-testimonial-name-${index + 1}`}>
                    {testimonial.name}
                  </cite>
                  <span aria-hidden="true" className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground" data-testid={`text-testimonial-location-${index + 1}`}>
                    {testimonial.location}
                  </span>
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
    </section>
  );
}
