import { getImageProps } from "next/image";
import { CLOUDINARY_CLOUD_NAME } from "@/lib/cloudinary-url";

/** A phone shows a tall middle slice of a hero photo: it gets just that slice. */
const PHONE_CROP = "c_fill,w_480,h_900,q_auto,f_auto";

/**
 * A full-bleed hero photo: the largest thing on its page's first screen, so it
 * is in the HTML at high priority. Fills its positioned parent. Phones held
 * upright get a crop of the part they show instead of a wide photo of which
 * two thirds is cut off — fewer bytes, and sharper.
 */
export function HeroPhoto({
  src,
  publicId,
  alt,
  fetchPriority = "high",
}: {
  src: string;
  /** The photo's Cloudinary ID; without one (a full URL, a local file) every screen gets `src`. */
  publicId?: string | null;
  alt: string;
  /** "low" for a photo that is not on the first screen, such as a later carousel slide. */
  fetchPriority?: "high" | "low" | "auto";
}) {
  // Heroes sit under a dark overlay, which hides what the lower quality costs.
  const common = { alt, fill: true, sizes: "100vw", quality: 60, loading: "eager", fetchPriority } as const;
  const { props: wide } = getImageProps({ ...common, src });
  const crop =
    publicId && !/^(https?:)?\//i.test(publicId)
      ? getImageProps({
          ...common,
          src: `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${PHONE_CROP}/${publicId}`,
        }).props
      : null;

  return (
    <picture>
      {crop && <source media="(max-width: 40rem) and (max-aspect-ratio: 3/4)" srcSet={crop.srcSet} sizes="100vw" />}
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt is in the props */}
      <img {...wide} className="object-cover" />
    </picture>
  );
}
