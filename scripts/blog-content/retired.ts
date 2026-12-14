/**
 * Trip guides that have been folded into the product page they describe.
 *
 * A "<Trip>: The Complete Guide" article covered the same route, cost and
 * inclusions as the trip's own page, under the same name, and Google ranked the
 * article instead of the page that can be booked. Each one listed here is kept
 * in the files only — its database row has been deleted
 * (scripts/delete-archived.mts) — and its URL redirects permanently to the
 * product page on the right (scripts/retire-packages-and-guides.mts).
 *
 *   - `[[post:<retired>|text]]` renders as a link to the product page
 *   - a retired guide is never published, never listed under a product's
 *     "Trekking Guides & Articles" and never offered as further reading
 *
 * The same goes for an article that walked through a trip we sell day by day,
 * or priced it, under the trip's own name ("Everest Base Camp Trek Itinerary:
 * Day by Day"): it competed with the product page for the same searches, and
 * described a different itinerary from the one on sale. What it had that the
 * product page lacked (trail prices, ways to change the itinerary) was moved
 * onto the product page first (scripts/apply-seo-audit-2026-12-08.mts).
 *
 * To bring one back, delete its line, run scripts/apply-blog-content.mts and
 * remove its redirect.
 */
export const RETIRED_GUIDES: Record<string, string> = {
  "everest-base-camp-trek-complete-guide": "everest-base-camp-trek",
  "gokyo-lakes-trek-guide": "gokyo-lake-trek",  // "Gokyo Lakes Trek" -> "Gokyo Lake Trek"
  "annapurna-base-camp-trek-complete-guide": "annapurna-base-camp-trek",
  "annapurna-circuit-trek-complete-guide": "annapurna-circuit-trek",
  "mardi-himal-trek-complete-guide": "mardi-himal-trek",
  "langtang-valley-trek-complete-guide": "langtang-valley-trek",
  "manaslu-circuit-trek-complete-guide": "manaslu-circuit-trek",
  "dhaulagiri-circuit-trek-guide": "dhaulagiri-circuit-trek",
  "churen-himal-base-camp-trek-guide": "churen-himal-base-camp-trek",
  "ganesh-himal-trek-guide": "ganesh-himal-trek",
  "khori-himal-trek-guide": "khori-himal-trek",
  "guerrilla-trek-guide": "guerrilla-trek",
  "lamjung-himal-trek-guide": "lamjung-himal-trek",
  "helambu-trek-guide": "helambu-trek",
  "badimalika-trek-guide": "badimalika-trek",
  "humla-limi-valley-trek-guide": "humla-limi-valley-trek",
  "jomsom-dolpo-trek-guide": "jomsom-dolpo-trek",  // "Jomsom to Dolpo Trek" -> "Jomsom Dolpo Trek"
  "ramaroshan-lakes-trek-guide": "ramaroshan-lakes-trek",
  "serang-gompa-trek-guide": "serang-gompa-trek",
  "kanchenjunga-north-base-camp-trek-guide": "kanchenjunga-north-base-camp-trek",
  "kanchenjunga-south-base-camp-trek-guide": "kanchenjunga-south-base-camp-trek",
  "langtang-ganja-la-pass-trek-guide": "langtang-ganja-la-pass-trek",
  "tsho-rolpa-trek-guide": "tsho-rolpa-trek",
  "lower-manaslu-trek-guide": "lower-manaslu-trek",
  "lower-mustang-trek-guide": "lower-mustang-trek",
  "rupina-la-pass-trek-guide": "rupina-la-pass-trek",
  "tilman-pass-trek-guide": "tilman-pass-trek",
  "sherpani-col-passes-trek-guide": "sherpani-col-passes-trek",
  "saribung-pass-trek-guide": "saribung-pass-trek",
  "teri-la-pass-trek-guide": "teri-la-pass-trek",
  "best-of-nepal-tour-guide": "best-of-nepal-tour",
  "kathmandu-pokhara-tour-guide": "kathmandu-pokhara-tour",
  "buddhist-pilgrimage-tour-nepal-guide": "buddhist-pilgrimage-tour-nepal",  // "Buddhist Pilgrimage Tour in Nepal" -> "Buddhist Pilgrimage Tour in Nepal – 6 Days"
  "hindu-pilgrimage-tour-guide": "hindu-pilgrimage-tour",  // "Hindu Pilgrimage Tour in Nepal" -> "Hindu Pilgrimage Tour"
  "sirubari-village-tour-guide": "sirubari-village-tour",
  "ghalegaun-ghanpokhara-village-tour-guide": "ghalegaun-ghanpokhara-village-tour",
  "himalayan-village-tour-guide": "himalayan-village-tour",
  "bungmati-khokana-village-tour-guide": "bungmati-khokana-village-tour",  // "Bungamati & Khokana Village Tour" -> "Bungmati Khokana Village Tour – 1 Day"
  "pharping-dakshinkali-tour-guide": "pharping-dakshinkali-tour",  // "Pharping & Dakshinkali Tour" -> "Pharping Dakshinkali Tour – 1 Day"
  "chandragiri-cable-car-tour-guide": "chandragiri-cable-car-tour",  // "Chandragiri Cable Car Tour" -> "Chandragiri Cable Car Tour – 1 Day"
  "dhulikhel-namobuddha-hike-guide": "dhulikhel-namobuddha-hike",
  "secret-food-tour-in-kathmandu-guide": "secret-food-tour-in-kathmandu",  // "Secret Food Tour in Kathmandu" -> "Secret Food Tour in Kathmandu – 1 Day"
  "langtang-helicopter-tour-guide": "langtang-helicopter-tour-from-kathmandu",  // "Langtang Helicopter Tour from Kathmandu" -> "Langtang Helicopter Tour from Kathmandu – 1 Day"
  "muktinath-damodar-kunda-helicopter-tour-guide": "muktinath-damodar-kunda-helicopter-tour",  // "Muktinath & Damodar Kunda Helicopter Tour" -> "Muktinath Damodar Kunda Helicopter Tour – 1 Day"
  "ultra-light-flight-in-pokhara-guide": "ultra-light-flight-in-pokhara",  // "Ultralight Flight in Pokhara" -> "Ultra Light Flight in Pokhara Nepal – 1 Day"
  "five-himalayan-viewpoints-tour-guide": "five-himalayan-viewpoints-tour-from-pokhara",
  "trishuli-river-rafting-2-days-guide": "trishuli-river-rafting-2-days",  // "Trishuli River Rafting, 2 Days" -> "Trishuli River Rafting – 1 Night 2 Days"
  "seti-river-rafting-in-pokhara-guide": "seti-river-rafting-in-pokhara",  // "Seti River Rafting in Pokhara" -> "Seti River Rafting in Pokhara – 1 Day"
  "atv-adventure-tour-in-pokhara-guide": "atv-adventure-tour-in-pokhara",  // "ATV Adventure Tour in Pokhara" -> "ATV Adventure Tour in Pokhara – 1 Day"
  "bungee-jump-in-bhote-koshi-guide": "bungee-jump-in-bhote-koshi",
  "rafting-in-bhote-koshi-river-guide": "rafting-in-bhote-koshi-river",  // "Rafting the Bhote Koshi" -> "Rafting in Bhote Koshi River"
  "rafting-in-marsyangdi-river-guide": "rafting-in-marsyangdi-river",  // "Rafting the Marsyangdi" -> "Rafting in Marsyangdi River"
  "parahawking-in-pokhara-guide": "parahawking-in-pokhara",
  "pokhara-helicopter-sightseeing-tour-guide": "pokhara-helicopter-sightseeing-tour",
  "chulu-west-peak-climbing-guide": "chulu-west-peak-climbing",
  "chulu-east-peak-climbing-guide": "chulu-east-peak-climbing",
  "chulu-far-east-climbing-guide": "chulu-far-east-climbing",
  "pisang-peak-climbing-guide": "pisang-peak-climbing",
  "dhampus-peak-climbing-guide": "dhampus-peak-climbing",
  "singu-chuli-peak-climbing-guide": "singu-chuli-peak-climbing",
  "tukuche-peak-expedition-guide": "tukuche-peak-expedition",
  "tilicho-peak-expedition-guide": "tilicho-peak-expedition",
  "pokalde-peak-climbing-guide": "pokalde-peak-climbing",
  "kyajo-ri-peak-climbing-guide": "kyajo-ri-peak-climbing",
  "kwangde-peak-climbing-guide": "kwangde-peak-climbing",
  "phari-lapcha-peak-climbing-guide": "phari-lapcha-peak-climbing",
  "nirekha-peak-climbing-guide": "nirekha-peak-climbing",
  "kusum-kanguru-peak-climbing-guide": "kusum-kanguru-peak-climbing",
  "cholatse-expedition-guide": "cholatse-expedition",
  "thamserku-expedition-guide": "thamserku-expedition",
  "naya-kanga-peak-climbing-guide": "naya-kanga-peak-climbing",
  "paldor-peak-climbing-guide": "paldor-peak-climbing",
  "langshisha-ri-expedition-guide": "langshisha-ri-expedition",
  "jugal-himal-gyalzen-peak-climbing-guide": "jugal-himal-gyalzen-peak-climbing",  // "Gyalzen Peak & the Jugal Himal" -> "Jugal Himal Gyalzen Peak Climbing"
  "pachermo-peak-climbing-guide": "pachermo-peak-climbing",
  "bokta-peak-climbing-guide": "bokta-peak-climbing",
  "dorje-lakpa-expedition-guide": "dorje-lakpa-expedition",
  "langtang-lirung-expedition-guide": "langtang-lirung-expedition",
  "samdo-peak-climbing-guide": "samdo-peak-climbing",
  "larkya-peak-climbing-guide": "larkya-peak-climbing",
  "abi-peak-climbing-guide": "abi-peak-climbing",
  "saribung-peak-climbing-guide": "saribung-peak-climbing",
  "lhotse-expedition-guide": "lhotse-expedition",
  "makalu-expedition-guide": "makalu-expedition",
  "annapurna-expedition-guide": "annapurna-expedition",  // "Annapurna I Expedition" -> "Annapurna Expedition"
  "baruntse-expedition-guide": "baruntse-expedition",
  "himlung-himal-expedition-guide": "himlung-himal-expedition",
  "pumori-expedition-guide": "pumori-expedition",
  "chamlang-expedition-guide": "chamlang-expedition",
  "gangapurna-expedition-guide": "gangapurna-expedition",
  "annapurna-south-expedition-guide": "annapurna-south-expedition",
  "kang-guru-expedition-guide": "kang-guru-expedition",
  "putha-hiunchuli-expedition-guide": "putha-hiunchuli-expedition",
  "api-himal-expedition-guide": "api-himal-expedition",
  "kanjirowa-expedition-guide": "kanjirowa-expedition",
  "upper-mustang-trek-complete-guide": "upper-mustang-trek",
  "everest-three-passes-trek-guide": "everest-three-pass-trek",  // "Everest Three Passes Trek" -> "Everest Three Pass Trek"
  "everest-base-camp-helicopter-return-guide": "everest-base-camp-trek-with-helicopter-return",
  "everest-base-camp-helicopter-tour-guide": "everest-base-camp-helicopter-tour",
  "annapurna-base-camp-helicopter-tour-guide": "annapurna-base-camp-helicopter-tour",
  "poon-hill-trek-guide": "poonhill-trek",  // "Poon Hill Trek" -> "Poonhill Trek"
  "mohare-danda-community-trek-guide": "mohare-danda-trek",
  "khopra-danda-trek-guide": "khopra-danda-trek",
  "tilicho-lake-trek-guide": "tilicho-lake-trek",
  "nar-phu-valley-trek-guide": "nar-phu-valley-trek",
  "jomsom-muktinath-trek-guide": "jomsom-muktinath-trek",
  "muktinath-pilgrimage-guide": "muktinath-pilgrimage-tour",  // "Muktinath Pilgrimage Guide" -> "Muktinath Pilgrimage Tour"
  "tsum-valley-trek-guide": "tsum-valley-trek",
  "ruby-valley-trek-guide": "ruby-valley-circuit-trek",  // "Ruby Valley Trek" -> "Ruby Valley Circuit Trek"
  "tamang-heritage-trail-guide": "tamang-heritage-trek",  // "Tamang Heritage Trail" -> "Tamang Heritage Trek"
  "gosaikunda-lake-trek-guide": "gosaikunda-lake-trek",
  "panch-pokhari-trek-guide": "panch-pokhari-trek",
  "ama-yangri-trek-guide": "ama-yangri-trek",
  "rolwaling-valley-and-tashi-lapcha-guide": "rolwaling-valley-trek",  // "Rolwaling Valley and the Tashi Lapcha" -> "Rolwaling Valley Trek"
  "makalu-base-camp-trek-guide": "makalu-base-camp-trek",
  "kanchenjunga-circuit-trek-guide": "kanchenjunga-circuit-trek",
  "pikey-peak-trek-guide": "pikey-peak-trek",
  "red-panda-trail-trek-guide": "red-panda-trail-trek",
  "mundum-trail-trek-guide": "mundum-trek",  // "Mundum Trail Trek" -> "Mundum Trek"
  "rara-lake-trek-guide": "rara-lake-trek",
  "api-himal-base-camp-trek-guide": "api-himal-base-camp-trek",
  "lower-dolpo-trek-guide": "lower-dolpo-trek",
  "upper-dolpo-trek-guide": "upper-dolpo-trek",
  "shey-phoksundo-lake-trek-guide": "shey-phoksundo-lake-trek",
  "paragliding-in-pokhara-guide": "paragliding-in-pokhara",  // "Paragliding in Pokhara" -> "Paragliding in Pokhara, Nepal – 1 Day"
  "island-peak-climbing-guide": "island-peak-climbing",
  "mera-peak-climbing-guide": "mera-peak-climbing",
  "lobuche-east-peak-climbing-guide": "lobuche-east-peak-climbing",
  "yala-peak-climbing-guide": "yala-peak-climbing",
  "ama-dablam-expedition-guide": "ama-dablam-expedition",
  "everest-expedition-guide": "everest-expedition",
  "manaslu-expedition-guide": "manaslu-expedition",
  // Day-by-day, cost and altitude articles for a trip we sell (December 2026):
  // 14-day and 9-day versions of trips sold as 12 and 5 days.
  "everest-base-camp-trek-itinerary-day-by-day": "everest-base-camp-trek",
  "everest-base-camp-trek-cost-breakdown": "everest-base-camp-trek",
  "everest-base-camp-trek-altitude-profile": "everest-base-camp-trek",
  "annapurna-base-camp-trek-itinerary": "annapurna-base-camp-trek",
};
