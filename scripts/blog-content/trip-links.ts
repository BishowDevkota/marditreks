/**
 * A closing paragraph, with links to the trips it is about, for articles whose
 * text linked to fewer than three. The Related Treks cards under an article do
 * not say why a trip belongs there; a sentence does, and its anchor text tells
 * a reader (and Google) what the linked page is for.
 *
 * Appended by renderArticle (build.ts). Links are the usual [[trek:slug|text]]
 * tokens, so a trip that is renamed or retired fails the build loudly.
 */
export const TRIP_LINKS: Record<string, string> = {
  "nepal-trekking-packing-list":
    "How much of this list you need depends on how high and how long you go. Three days on the [[trek:poonhill-trek|Poon Hill trek]] ask for far less than the [[trek:everest-base-camp-trek|Everest Base Camp trek]] or a crossing of the Larkya La on the [[trek:manaslu-circuit-trek|Manaslu Circuit trek]]; each of those pages has its own packing list.",
  "travel-insurance-for-trekking-in-nepal":
    "Check the altitude limit on your policy against the trip you have booked: the [[trek:annapurna-base-camp-trek|Annapurna Base Camp trek]] tops out at 4,130 m, the [[trek:everest-base-camp-trek|Everest Base Camp trek]] goes above 5,500 m, and [[trek:island-peak-climbing|Island Peak climbing]] needs cover for roped mountaineering as well as height.",
  "guides-and-porters-in-nepal-rules-and-costs":
    "A licensed guide is included in the price of every trek we run, from the [[trek:annapurna-base-camp-trek|Annapurna Base Camp trek]] to restricted-area routes such as the [[trek:upper-mustang-trek|Upper Mustang trek]] and the [[trek:manaslu-circuit-trek|Manaslu Circuit trek]]. A porter can be added when you book, at the cost listed on the trip page.",
  "namche-bazaar-acclimatisation-guide":
    "Every Khumbu route we run stops at Namche to acclimatise: the [[trek:everest-base-camp-trek|Everest Base Camp trek itinerary]], the [[trek:gokyo-lake-trek|Gokyo Lakes trek]] and the shorter [[trek:everest-view-trek|Everest View trek]], which turns back above the town.",
  "tengboche-monastery-and-sherpa-culture":
    "You pass Tengboche on the [[trek:everest-base-camp-trek|Everest Base Camp trek]] and on the longer [[trek:everest-three-pass-trek|Everest Three Passes trek]]. If the monastery and the Sherpa villages matter more to you than base camp, look at the [[trek:everest-view-trek|Everest View trek]] instead.",
  "everest-base-camp-packing-list":
    "The same kit covers the [[trek:everest-base-camp-trek|12-day Everest Base Camp trek]] and the [[trek:gokyo-lake-trek|Gokyo Lakes trek]]. The [[trek:everest-three-pass-trek|Everest Three Passes trek]] is colder and longer at altitude, so take the warmer option wherever this list gives you a choice.",
  "larke-la-pass-crossing-guide":
    "The pass is the high point of the [[trek:manaslu-circuit-trek|Manaslu Circuit trek]], of the longer [[trek:tsum-valley-and-manaslu-circuit-trek|Tsum Valley and Manaslu Circuit trek]], and of the dedicated [[trek:larke-pass-trek|Larke Pass trek]]. Compare the itineraries for the number of nights each spends high before the crossing.",
  "peak-climbing-gear-list":
    "Use this list for [[trek:island-peak-climbing|Island Peak climbing]] and [[trek:lobuche-east-peak-climbing|Lobuche East climbing]]. [[trek:mera-peak-climbing|Mera Peak]] is less technical but colder, with a higher camp, so the boots and the sleeping bag matter more than the hardware.",
  "trekking-first-aid-kit-for-nepal":
    "Match the kit to how far you will be from help. On the [[trek:langtang-valley-trek|Langtang Valley trek]] there are lodges all the way; on the [[trek:upper-dolpo-trek|Upper Dolpo trek]] and the [[trek:manaslu-circuit-trek|Manaslu Circuit trek]] a clinic can be days away, and what you carry is what you have.",
  "stomach-illness-on-a-nepal-trek-medication-and-recovery":
    "A spare day makes all the difference if you fall ill. The [[trek:everest-base-camp-trek|Everest Base Camp trek]] has acclimatisation days to fall back on, and on the [[trek:annapurna-base-camp-trek-with-ghorepani-poonhill-trek|Annapurna Base Camp trek with Poon Hill]] or the [[trek:langtang-valley-trek|Langtang Valley trek]] we can add one when you book.",
  "illness-after-a-nepal-trek-symptoms-not-to-ignore":
    "Where you travelled is the first thing a doctor will ask. A lowland trip such as the [[trek:chitwan-national-park-tour-3-days|Chitwan National Park tour]] or the [[trek:bardia-jungle-safari-tour-5-days|Bardia jungle safari]] carries different risks from a high route such as the [[trek:everest-base-camp-trek|Everest Base Camp trek]], so keep your itinerary and say where you slept.",
  "buying-medicine-in-kathmandu-and-pokhara":
    "Whichever city you start from, there is time to shop before you leave. The [[trek:annapurna-circuit-trek|Annapurna Circuit trek]] and the [[trek:everest-base-camp-trek|Everest Base Camp trek]] begin from Kathmandu, and the [[trek:annapurna-base-camp-trek|Annapurna Base Camp trek]] begins from Pokhara.",
  "pre-and-post-trek-medication-guide-for-nepal":
    "Altitude medication is a decision to make for a particular route. Show your doctor the day-by-day heights of the [[trek:everest-base-camp-trek|Everest Base Camp trek]], the [[trek:annapurna-circuit-trek|Annapurna Circuit trek]] or the [[trek:manaslu-circuit-trek|Manaslu Circuit trek]]; each trip page has an altitude profile.",
  "tihar-dates-calendar-for-travellers":
    "To see the festival with someone who can explain it, plan a [[trek:kathmandu-day-tour|Kathmandu day tour]], a [[trek:bhaktapur-day-tour|Bhaktapur day tour]] or a [[trek:patan-day-tour|Patan day tour]] for one of the evenings above, when the lamps are lit.",
  "kathmandu-to-pokhara-road-status-october-2026":
    "The road matters most if your trip starts in Pokhara, as the [[trek:annapurna-base-camp-trek|Annapurna Base Camp trek]], the [[trek:mardi-himal-trek|Mardi Himal trek]] and the [[trek:poonhill-trek|Poon Hill trek]] all do. A flight between the two cities can be added when you book.",
  "flash-floods-without-rain-himalaya-trekking-safety":
    "Valley routes are where this matters most: the [[trek:manaslu-circuit-trek|Manaslu Circuit trek]] follows the Budhi Gandaki, the [[trek:langtang-valley-trek|Langtang Valley trek]] the Langtang Khola, and the [[trek:annapurna-circuit-trek|Annapurna Circuit trek]] the Marsyangdi. Ask us about current conditions before you fix dates.",
  "nepal-trekking-permits-explained":
    "We arrange the permits for every trek we run, including the restricted areas crossed by the [[trek:manaslu-circuit-trek|Manaslu Circuit trek]], the [[trek:upper-mustang-trek|Upper Mustang trek]] and the [[trek:nar-phu-valley-trek|Nar Phu Valley trek]]. Each trip page says which permits its price covers.",
  "nepal-visa-on-arrival-guide":
    "Count your trekking days before you choose a visa. The [[trek:annapurna-base-camp-trek|Annapurna Base Camp trek]] fits easily inside 15 days with time either side, the [[trek:everest-base-camp-trek|Everest Base Camp trek]] is a closer fit once Lukla flights are allowed for, and a [[trek:glimpse-of-nepal-tour|short Nepal tour]] needs no more than the shortest visa.",
  "best-time-for-everest-base-camp-trek":
    "Once you have settled on a month, compare the [[trek:everest-base-camp-trek|12-day Everest Base Camp trek]] with the [[trek:everest-base-camp-trek-with-helicopter-return|version that flies back by helicopter]]. The [[trek:gokyo-lake-trek|Gokyo Lakes trek]] keeps to the same seasons and is quieter in all of them.",
  "kala-patthar-vs-everest-base-camp":
    "You do not have to choose on foot: the [[trek:everest-base-camp-trek|Everest Base Camp trek]] includes both. If time is short, the [[trek:everest-base-camp-trek-with-helicopter-return|Everest Base Camp trek with helicopter return]] saves the walk out, and the [[trek:everest-base-camp-helicopter-tour|Everest Base Camp helicopter tour]] shows you the view in a morning.",
  "nma-peak-permits-and-fees":
    "The permit is part of the price when you climb with us. See what else is covered on the [[trek:island-peak-climbing|Island Peak climbing]], [[trek:mera-peak-climbing|Mera Peak climbing]] and [[trek:ama-dablam-expedition|Ama Dablam expedition]] pages.",
  "meditation-retreats-in-nepal-after-a-trek":
    "A quiet trip pairs well with a retreat. The [[trek:lumbini-tour|Lumbini tour]] visits the Buddha's birthplace, the [[trek:dhulikhel-namobuddha-hike|Dhulikhel to Namobuddha hike]] ends at a working monastery, and the [[trek:tsum-valley-trek|Tsum Valley trek]] walks through one of the most devout valleys in the country.",
  "post-trek-recovery-what-your-body-needs":
    "How much recovery you need depends on what you walked. Plan a day or two after the [[trek:annapurna-base-camp-trek|Annapurna Base Camp trek]], and several after the [[trek:annapurna-circuit-trek|Annapurna Circuit trek]] or the [[trek:everest-base-camp-trek|Everest Base Camp trek]] before you start anything else.",
  "kukur-tihar-day-of-the-dogs":
    "Our guides can time a [[trek:kathmandu-day-tour|Kathmandu day tour]] or a [[trek:bhaktapur-day-tour|Bhaktapur day tour]] for the day itself, and a [[trek:pokhara-day-tour|Pokhara day tour]] shows you the same festival by the lake.",
  "tihar-food-guide-sel-roti-and-sweets":
    "To taste more of it in one evening, join the [[trek:secret-food-tour-in-kathmandu|Kathmandu food tour]]. A stay in a village, such as the [[trek:sirubari-village-tour|Sirubari village tour]] or the [[trek:ghalegaun-ghanpokhara-village-tour|Ghalegaun and Ghanpokhara village tour]], is where you are most likely to see sel roti being made.",
  "bhai-tika-guide-for-visitors":
    "Families celebrate at home, so a homestay is the natural place to be invited in. Look at the [[trek:sirubari-village-tour|Sirubari village tour]], the [[trek:ghalegaun-ghanpokhara-village-tour|Ghalegaun and Ghanpokhara village tour]] or the [[trek:himalayan-village-tour|Himalayan village tour]].",
  "food-on-the-trail-in-nepal":
    "Menus follow the trail. On the [[trek:poonhill-trek|Poon Hill trek]] and the [[trek:annapurna-base-camp-trek|Annapurna Base Camp trek]] the choice is wide; on the [[trek:langtang-valley-trek|Langtang Valley trek]] look out for local yak cheese, and above Namche on the [[trek:everest-base-camp-trek|Everest Base Camp trek]] expect simpler plates and higher prices.",
  "bhaktapur-travel-guide":
    "We run a [[trek:bhaktapur-day-tour|guided Bhaktapur day tour]]. It also fits into the [[trek:seven-world-heritage-kathmandu-day-tour|Kathmandu World Heritage tour]], or follows an early start on the [[trek:nagarkot-sunrise-tour|Nagarkot sunrise tour]].",
  "mha-puja-and-nepal-sambat-new-year":
    "The Newar cities are the place to see it. Our [[trek:patan-day-tour|Patan day tour]] and [[trek:bhaktapur-day-tour|Bhaktapur day tour]] can be timed for the new year, and the [[trek:secret-food-tour-in-kathmandu|Kathmandu food tour]] includes Newar dishes you will recognise from the feast.",
  "photographing-tihar-in-nepal":
    "If photographs are the reason for the trip, the [[trek:kathmandu-photography-tour|Kathmandu photography tour]] works around the light, the [[trek:nepal-photography-tour|Nepal photography tour]] carries on to the mountains, and a [[trek:bhaktapur-day-tour|Bhaktapur day tour]] gives you the best of the lamps in one evening.",
  "everest-base-camp-trek-cost-breakdown":
    "Current group prices and add-ons are on the [[trek:everest-base-camp-trek|Everest Base Camp trek itinerary and cost]] page. Compare them with the [[trek:everest-base-camp-trek-with-helicopter-return|helicopter-return version]] and the [[trek:gokyo-lake-trek|Gokyo Lakes trek]] before you decide.",
};
