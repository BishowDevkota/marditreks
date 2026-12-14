import { Calendar, MapPin } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";

interface TimelineEvent {
  year?: string;
  title?: string;
  description?: string;
}

interface TimelineProps {
  heading?: string;
  description?: string;
  events?: TimelineEvent[];
  badge?: string;
}

function TimelineCard({ event, index, isLeft }: { event: TimelineEvent; index: number; isLeft: boolean }) {
  return (
    <div
      className={`relative flex flex-col gap-4 lg:flex-row lg:items-start ${isLeft ? "lg:flex-row" : "lg:flex-row-reverse"}`}
    >
      {/* Timeline dot */}
      <div className="absolute left-0 z-10 lg:left-1/2 lg:-translate-x-1/2">
        <Reveal
          from="pop"
          className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-primary bg-background shadow-md"
        >
          <Calendar className="h-5 w-5 text-primary" />
        </Reveal>
      </div>

      {/* Content card — arrives from the side it sits on */}
      <Reveal
        from={isLeft ? "left" : "right"}
        distance={32}
        delay={Math.min(index, 3) * 0.06 + 0.1}
        className={`ml-16 w-[calc(100%-4rem)] lg:ml-0 lg:w-[calc(50%-3rem)] ${
          isLeft ? "lg:pr-8 lg:text-right" : "lg:pl-8"
        }`}
      >
        <div className="group relative overflow-hidden rounded-2xl border border-border bg-background p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg">
          {/* Corner accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-8 -top-8 h-20 w-20 rounded-full bg-primary/5 transition-transform duration-500 group-hover:scale-125"
          />
          <span className="relative inline-block rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
            {event.year}
          </span>
          <h3 className="relative mt-3 text-xl font-semibold text-foreground">{event.title}</h3>
          <p className="relative mt-2 text-sm leading-relaxed text-text-muted">{event.description}</p>
        </div>
      </Reveal>

      {/* Spacer */}
      <div className="hidden w-[calc(50%-3rem)] lg:block" />
    </div>
  );
}

export function Timeline({ heading, description, events, badge }: TimelineProps) {
  // No stand-in history: with no events in the CMS the section is left out.
  if (!events || events.length === 0) return null;
  const resolvedEvents = events;

  return (
    <section className="bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Stagger>
          <StaggerItem from="left" className="flex items-center gap-3">
            <span className="h-px w-8 bg-secondary" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-secondary">{badge || "Our Journey"}</span>
          </StaggerItem>
          <StaggerItem as="h2" className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {heading || "Company Timeline"}
          </StaggerItem>
        </Stagger>

        <div className="relative mt-16">
          {/* Vertical line — draws downward as the timeline comes into view */}
          <Reveal
            from="draw"
            duration={1.6}
            className="absolute left-[23px] top-0 h-full w-px origin-top bg-border lg:left-1/2 lg:-translate-x-px"
            aria-hidden="true"
          />

          <div className="space-y-12">
            {resolvedEvents.map((event, i) => (
              <TimelineCard key={i} event={event} index={i} isLeft={i % 2 === 0} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
