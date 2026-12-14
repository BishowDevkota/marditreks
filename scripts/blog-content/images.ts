/**
 * Photographs uploaded for the blog itself rather than for a product page.
 *
 * Article images are normally validated against the hero and gallery images of
 * the live catalogue, which keeps every figure pointing at a file that exists.
 * A festival series needs pictures no product owns — a bamboo swing, a bowl of
 * jamara, the Navadurga dancers — so those are uploaded to their own Cloudinary
 * folder and listed here, and apply-blog-content.mts accepts them as valid IDs.
 *
 * Every entry is credited in scripts/gallery-content/PHOTO-CREDITS.md under
 * the heading named beside it.
 */
const dashain = (name: string) => `mardi-treks/blog-dashain/blog-dashain-${name}`;

/** "Dashain blog series" — Wikimedia Commons, CC BY / CC BY-SA / public domain. */
export const DASHAIN = {
  swingSunset: dashain("00-dashain-swing"),
  swingKites: dashain("01-soaring-high-in-dashain"),
  jamara: dashain("02-jamara1"),
  tikaRice: dashain("03-aakshta"),
  tikaTray: dashain("04-sweets-and-fruits-with-dashain-jamara"),
  altar: dashain("05-dashain-ritual"),
  paintingHouse: dashain("06-preparing-house-for-dashain-festival"),
  carryingMud: dashain("07-women-carrying-mud-to-paint-home-for-the-dashain-festival"),
  kot1856: dashain("08-dashain-1856"),
  navadurgaDance: dashain("09-nava-durga-dance"),
  mahakaliMask: dashain("10-goddess-mahakali-nava-durga"),
  selRoti: dashain("11-sel-roti-nepal"),
  thali: dashain("12-traditional-nepali-thali"),
  goatsMustang: dashain("13-flush-of-goat-mustang-02"),
  goatsBridge: dashain("14-abc-goats-crossing-a-suspension-footbridge-on-the-approach-t"),
  gorkhaDurbar: dashain("15-gorkha-durbar-view"),
  cableCar: dashain("16-manakamana-cable-car-01"),
  manakamana: dashain("17-manakamana-temple-mankamana-gorkha-nepal-rajesh-dhungana-3"),
  taleju: dashain("18-05-taleju-temple"),
  asanBazaar: dashain("19-asan-bazaar-in-kathmandu-nepal-24342552331"),
  hanumanDhokaNight: dashain("20-night-scene-of-hanuman-dhoka"),
  bindhyabasini: dashain("21-bindhyabasini-temple-9048739188"),
  durgaIdol: dashain("22-goddess-durga-fighting-mahishasura-the-buffalo-demon-hindu-m"),
  cableCarClouds: dashain("23-manakamana-cable-car-gorkha"),
  goatsTrail: dashain("24-flock-of-goats"),
  navadurgaTemple: dashain("25-nawa-durga-temple-bhaktapur-nepal-rajesh-dhungana-1"),
} as const;

const festivals = (name: string) => `mardi-treks/blog-festivals/blog-festivals-${name}`;

/**
 * "Tihar, Chhath and autumn 2026 blog series" — Wikimedia Commons, CC BY /
 * CC BY-SA. Each was looked at before it was captioned; the alt text in the
 * articles describes what the photograph actually shows.
 */
export const FESTIVALS = {
  lightingLamps: festivals("00-sister-lighting-traditional-lamp-during-tihar-festival"),
  kathmanduTiharNight: festivals("01-kathmandu-tihar-swayambhu"),
  kukurTiharGarland: festivals("02-kukur-tihar-where-we-worship-dogs"),
  kukurTiharResting: festivals("03-dog-in-kathmandu-after-kukur-puja"),
  cowWorship: festivals("04-the-cow-worship"),
  bhaiTikaTray: festivals("05-sapta-rangi-tika-for-bhai-tika"),
  bhaiTikaCeremony: festivals("06-bhaitika-02"),
  rangoliChalk: festivals("07-tihar-traditional-rangoli-in-janakpur-nepal-2016-10-30"),
  rangoliColoured: festivals("08-the-colourful-rangoli"),
  traditionalDress: festivals("09-saving-culture"),
  marigoldStall: festivals("10-flower-shop-in-naxal"),
  deusiDance: festivals("11-kirat-welfare-trust-deusi-bhailo-2079-bs-5"),
  crow: festivals("12-large-billed-crow-wild-crow-hiledole-height-tarkeshwor-munic"),
  chhathJanakpurDusk: festivals("13-chhath-festival-at-gangasagar-janakpur-20221031"),
  chhathArghya: festivals("14-celebrating-chhath-in-kataiya-saptari-by-giving-argha-to-sun"),
  chhathPrasad: festivals("15-chhath-puja-prasad"),
  janakiMandir: festivals("16-janaki-temple-janakpur-dhanusha-nepal-rajesh-dhungana-32"),
  maniRimduCourtyard: festivals("17-mani-rimdu-festival-tengboche-monastery-nepal-01"),
  maniRimduCymbals: festivals("18-mani-rimdu-festival-tengboche-monastery-nepal-02"),
  harvestTerai: festivals("19-life-in-terai-nepal-01"),
  luklaTwinOtter: festivals("20-lukla-airport-dhc-6-twin-otter-yeti-airlines-nepal"),
  sevenColourTika: festivals("21-hindu-festival-of-tihar-08"),
  kukurTiharCollar: festivals("22-kukur-tihar-2"),
} as const;

const free = (name: string) => `mardi-treks/blog-free/blog-free-${name}`;

/**
 * Blog-only photographs that are free of copyright: every one is CC0 (public
 * domain dedication) on Wikimedia Commons, so no credit is needed in the
 * caption or anywhere else. Used by the NPL article and the November 2026
 * series. Sources are listed in scripts/gallery-content/PHOTO-CREDITS.md for
 * provenance only.
 */
export const FREE = {
  kirtipurDusk: free("00-dusk-from-kirtipur-nepal"),
  kathmanduView: free("01-view-from-kathmandu"),
  janakiMandirNight: free("02-janaki-mandir-janakpur-nepal"),
  nagarjunView: free("03-nagarjun-national-park"),
  shivapuriTrailSign: free("04-trail-signboard-at-sano-deurali-in-shivapuri-nagarjun-nation"),
  /** Cropped before upload to remove a watermark in the corner. */
  lightingLamps: free("05-lighting-lamps"),
  annapurnaSanctuary: free("06-annapurna-base-camp-trekking-route"),
  /** Uploaded with an earlier batch, under its own folder; also CC0. */
  baghBhairabSwords: "mardi-treks/blog-kathmandu/blog-kathmandu-02-kirtipur-swords",
} as const;

/**
 * A photograph a product page already carries — its hero or one from its
 * gallery — by product slug and the file's own name.
 */
export const trekImage = (slug: string, name: string) => `mardi-treks/${slug}/${slug}-${name}`;

/** Every blog-only image ID, for the validator. */
/**
 * Product photographs that articles use and no live product lists any more:
 * the products that carried them were deleted (scripts/delete-archived.mts) or
 * changed their gallery. The files are still in Cloudinary — do not delete
 * them there, published articles show them.
 */
const FROM_FORMER_PRODUCTS = [
  "mardi-treks/annapurna-base-camp-trek/annapurna-base-camp-trek-00-annapurna-base-camp-perspective",
  "mardi-treks/annapurna-base-camp-trek/annapurna-base-camp-trek-01-abc-deurali-on-the-annapurna-base-camp-trek-nepal-2016",
  "mardi-treks/annapurna-base-camp-trek/annapurna-base-camp-trek-02-annapurna-base-camp-2008",
  "mardi-treks/annapurna-base-camp-trek/annapurna-base-camp-trek-03-ghandruk-jhinudanda-54-modi-khola-dorf-2013-gje",
  "mardi-treks/annapurna-base-camp-trek/annapurna-base-camp-trek-04-jhinudanda-landruk-18-modi-khola-bruecke-2013-gje",
  "mardi-treks/annapurna-base-camp-trek/annapurna-base-camp-trek-05-beautiful-flower-and-mt-machhapuchchhre",
  "mardi-treks/bardia-national-park-tour-4-days/bardia-national-park-tour-4-days-00-grassland-of-bardia-national-park",
  "mardi-treks/bardia-national-park-tour-4-days/bardia-national-park-tour-4-days-06-tiger-bardiya",
  "mardi-treks/jomsom-muktinath-trek/jomsom-muktinath-trek-00-way-to-muktinath-from-jomsom-nepal",
  "mardi-treks/kathmandu-valley-tour/kathmandu-valley-tour-04-mountain-scene-from-nagarkot-nepal-flickr-thapa-laxman",
  "mardi-treks/kathmandu-valley-tour/kathmandu-valley-tour-06-sunrise-at-nagarkot-nepal-3",
  "mardi-treks/khopra-danda-trek/khopra-danda-trek-00-ghorepani-poon-hill-trek",
  "mardi-treks/khopra-danda-trek/khopra-danda-trek-05-ghandruk-terrace-farming",
  "mardi-treks/khori-himal-trek/khori-himal-trek-00-sikles-village",
  "mardi-treks/khori-himal-trek/khori-himal-trek-01-sikles-sunrise",
  "mardi-treks/khori-himal-trek/khori-himal-trek-02-lamjung-kailas-from-kori",
  "mardi-treks/lower-mustang-trek/lower-mustang-trek-00-bus-stand-jomsom-village-wlv-0671",
  "mardi-treks/lower-mustang-trek/lower-mustang-trek-02-muktinath-valley-entrance-nepal",
  "mardi-treks/lower-mustang-trek/lower-mustang-trek-06-farming-in-kagbeni-nepal",
  "mardi-treks/mardi-himal-trek-with-annapurna-base-camp/mardi-himal-trek-with-annapurna-base-camp-05-dense-rhododendron-forests-with-background-of-machapuchare-m",
  "mardi-treks/mardi-himal-trek/mardi-himal-trek-00-high-camp-of-mardi-himal-trek-08",
  "mardi-treks/mardi-himal-trek/mardi-himal-trek-01-golden-hour-view-from-badal-dada-in-mardi-himal-trek",
  "mardi-treks/mardi-himal-trek/mardi-himal-trek-02-sunrise-from-mardi",
  "mardi-treks/mardi-himal-trek/mardi-himal-trek-04-bus-journey-from-kathmandu-to-pokhara-nepal-feb-2013-8595055",
  "mardi-treks/mardi-himal-trek/mardi-himal-trek-06-pokhara-phewa-lake-2-nepal",
  "mardi-treks/mohare-danda-trek/mohare-danda-trek-00-annapurna-i-annapurna-south-and-himchuli-from-ghorepani-poon",
  "mardi-treks/poonhill-trek/poonhill-trek-00-landscape-view-of-poon-hill",
  "mardi-treks/poonhill-trek/poonhill-trek-02-annapurna-i-annapurna-south-and-himchuli-from-ghorepani-poon",
  "mardi-treks/poonhill-trek/poonhill-trek-03-160315-019-view-from-poon-hill",
  "mardi-treks/poonhill-trek/poonhill-trek-04-ghorepaani-ghandruk-trail-1",
  "mardi-treks/poonhill-trek/poonhill-trek-05-ghorepaani-ghandruk-trail-2",
  "mardi-treks/poonhill-trek/poonhill-trek-06-banthanti-tadapani-ghorepaani-1",
  "mardi-treks/short-annapurna-circuit-trek/short-annapurna-circuit-trek-00-upper-pisang-manang-annapurna-consercvation-area-nepal",
  "mardi-treks/short-annapurna-circuit-trek/short-annapurna-circuit-trek-03-thorong-la-muktinath-valley-himalaya-nepal",
  "mardi-treks/upper-mustang-trek/upper-mustang-trek-00-choprang-gompa-lo-manthang-15377480134",
  "mardi-treks/upper-mustang-trek/upper-mustang-trek-02-health-post-at-jomsom-village-wlv-0704",
  "mardi-treks/upper-mustang-trek/upper-mustang-trek-03-chhoser-upper-mustang-1",
  "mardi-treks/upper-mustang-trek/upper-mustang-trek-05-lomanthang-1",
];

export const BLOG_IMAGES: string[] = [
  ...Object.values(DASHAIN),
  ...Object.values(FESTIVALS),
  ...Object.values(FREE),
  ...FROM_FORMER_PRODUCTS,
];
