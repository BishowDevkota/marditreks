type Section = Record<string, unknown>;

/** A value's JSON with every object's keys sorted, so key order is not a change. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v !== null && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v
  );
}

/** A section's content on its own, without the date it carries. */
function withoutDate(section: Section): Section {
  const { contentUpdatedAt: _date, ...content } = section;
  return content;
}

/**
 * Gives each section of the CMS page content that differs from `before` a new
 * `contentUpdatedAt`, and carries the old date over to the ones that do not. Changes
 * `after` in place.
 */
export function stampChangedSections(
  before: Record<string, Section>,
  after: Record<string, Section>,
  now: Date = new Date()
): void {
  for (const [name, section] of Object.entries(after)) {
    if (section === null || typeof section !== "object") continue;
    const old = before[name];
    const same = old !== undefined && canonical(withoutDate(old)) === canonical(withoutDate(section));
    if (!same) section.contentUpdatedAt = now.toISOString();
    else if (old.contentUpdatedAt) section.contentUpdatedAt = old.contentUpdatedAt;
  }
}
