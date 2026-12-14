import { Shield, Users, Leaf, Heart, Tag, CreditCard, Map, Star, Mountain, Compass, Globe, Award, Smile, Sun } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";

const iconComponentMap: Record<string, React.ElementType> = {
  Shield, Users, Leaf, Heart, Tag, CreditCard,
  Map, Star, Mountain, Compass, Globe, Award, Smile, Sun,
};

const defaultIcon = Shield;

const defaultItems = [
  { icon: "Mountain", title: "Mardi Himal Specialists", description: "We run one trail and know it well, from a short trip out of Pokhara to the full trek to Base Camp." },
  { icon: "Heart", title: "Local Team", description: "We are based in Lakeside, Pokhara, and trek with local guides and porters, staying in family-run tea houses." },
  { icon: "Tag", title: "Clear Prices", description: "Each itinerary lists what is included, so you know the cost before you book." },
  { icon: "Leaf", title: "Responsible Trekking", description: "We follow Leave No Trace on the trail. The Annapurna Conservation Area permit pays for the area's upkeep." },
];

const iconColors = ["text-primary", "text-secondary", "text-gold", "text-primary", "text-secondary", "text-gold"];

export function WhyChooseUs({
  subtitle,
  heading,
  items,
  bgImage,
}: {
  subtitle?: string | null;
  heading?: string | null;
  items?: { icon: string; title: string; description: string }[] | null;
  bgImage?: string | null;
}) {
  const resolvedItems = items && items.length > 0 ? items : defaultItems;
  // Three across, unless that would leave one item alone on the last row and two across would not (4 items: 2 × 2).
  const twoAcross = resolvedItems.length % 3 === 1 && resolvedItems.length % 2 === 0;
  const resolvedBg = bgImage || "/images/home/why-choose-us-bg.webp";

  return (
    <section
      className="relative bg-background bg-cover bg-center bg-no-repeat py-12 sm:py-16"
      style={{ backgroundImage: `url('${resolvedBg}')` }}
    >
      {/* Overlay for readability */}
      <div className="absolute inset-0 bg-background/80" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Stagger>
          {/* Subtitle with decorative line */}
          <StaggerItem from="left" className="flex items-center gap-3">
            <span className="h-px w-8 bg-secondary" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-secondary">
              {subtitle || "Discover the Difference"}
            </span>
          </StaggerItem>

          {/* Heading */}
          <StaggerItem as="h2" className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {heading || "Why Trek With Us?"}
          </StaggerItem>
        </Stagger>

        {/* Grid */}
        <div className={`mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2 ${twoAcross ? "" : "lg:grid-cols-3"}`}>
          {resolvedItems.map((item, index) => {
            const Icon = iconComponentMap[item.icon] || defaultIcon;
            const colorClass = iconColors[index % iconColors.length];
            return (
              <Reveal key={item.title} delay={(index % 3) * 0.08} className="group flex items-start gap-5">
                <div className="flex h-14 w-14 min-w-14 items-center justify-center rounded-2xl bg-surface shadow-[0_8px_24px_-4px_rgba(0,0,0,0.08)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-4deg]">
                  <Icon className={`h-6 w-6 ${colorClass}`} />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{item.description}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
