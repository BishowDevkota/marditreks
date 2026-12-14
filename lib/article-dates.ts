/**
 * The "last modified" date an article reports to search engines.
 *
 * A post's updatedAt moves whenever its row is saved — on publishing, on a
 * byline or cache fix — so a post published a minute ago reported a
 * "modified" time thirty seconds after it went live, which reads as fake
 * freshness. Only a save more than a day after publication counts as an edit;
 * otherwise the article reports its publication date.
 */
const EDIT_GRACE_MS = 24 * 60 * 60 * 1000;

export function articleModified(published: Date | string | null | undefined, updated: Date | string | null | undefined): string | undefined {
  const pub = published ? new Date(published) : null;
  const upd = updated ? new Date(updated) : null;
  if (pub && Number.isNaN(pub.getTime())) return undefined;
  if (!upd || Number.isNaN(upd.getTime())) return pub?.toISOString();
  if (!pub) return upd.toISOString();
  return upd.getTime() - pub.getTime() > EDIT_GRACE_MS ? upd.toISOString() : pub.toISOString();
}
