/**
 * Mardi Himal combination treks in the Annapurna region, 14 December 2026.
 *
 * Trips that join the Mardi Himal ridge to the region's other routes:
 * Annapurna Base Camp, Poon Hill, the Annapurna Circuit, Tilicho Lake,
 * Jomsom and Muktinath, and Ghandruk. Each is
 * written out in full here, in the shape of the existing Mardi Himal Trek
 * page: itinerary, highlights, altitude note, inclusions, exclusions, ten
 * FAQs, group pricing and a porter add-on.
 *
 * Prices follow the existing Mardi Himal Trek: about $52 a day for the largest
 * group, $125 more for one person, and a porter at $35 a trekking day. Review
 * them in the admin before publishing.
 *
 * A slug already in the database is skipped and never changed, so new trips
 * can be added to COMBOS and the script run again: only the new ones are
 * created and published. The Treks menu is left alone: which trips it shows
 * is chosen in the admin. Gallery photos, the route map and weekly
 * departures are left for the admin too.
 *
 *   npx tsx scripts/create-mardi-combo-treks.mts                    # dry run
 *   npx tsx scripts/create-mardi-combo-treks.mts --apply            # create the new ones as drafts
 *   npx tsx scripts/create-mardi-combo-treks.mts --apply --publish  # create and publish
 *
 * Afterwards: npm run cache:refresh -- --revalidate-url https://marditreks.com
 */
import "dotenv/config";
import { prisma } from "@/lib/prisma";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const PUBLISH = args.includes("--publish");

const CATEGORY_SLUG = "treks";

/** Per-person price above the largest group's, as on the existing Mardi Himal Trek. */
const TIER_STEPS: [string, number][] = [
  ["1-1", 125],
  ["2-4", 100],
  ["5-7", 75],
  ["8-10", 50],
  ["11-14", 25],
  ["15-100", 0],
];
const PORTER_PER_DAY = 35;
const FLIGHT_PRICE = 115;

type Day = { title: string; elevation: string; stay: string; place: string; text: string };

const PLACE = {
  kathmandu: "Nepal's capital city and the main gateway to the Himalaya.",
  pokhara: "Nepal's lakeside city and the gateway to the Annapurna region.",
  airport: "Nepal's main international airport, in Kathmandu.",
  pitamDeurali: "A ridge-top stop with the first close views of Machhapuchhre and the Annapurnas.",
  forestCamp: "A quiet clearing in rhododendron and oak forest on the Mardi Himal ridge.",
  highCamp: "The last lodges below Mardi Himal Base Camp, facing Machhapuchhre.",
  badalDanda: "A grassy ridge between Low Camp and High Camp, often above the clouds.",
  landruk: "A Gurung village on the east bank of the Modi Khola, facing Ghandruk.",
  chhomrong: "The gateway village to the Annapurna Sanctuary, facing Annapurna South.",
  bamboo: "A cluster of lodges in the bamboo forest of the Modi Khola gorge.",
  deurali: "The last lodges in the gorge before the Annapurna Sanctuary opens out.",
  abc: "A glacial basin ringed by Annapurna I, Annapurna South, Hiunchuli and Machhapuchhre.",
  jhinuDanda: "A village above natural hot springs on the Modi Khola.",
  tadapani: "A forest village on the ridge, known for dawn views of Annapurna South.",
  ghorepani: "A Magar village below Poon Hill, the best-known viewpoint in the Annapurnas.",
  ulleri: "A Magar village at the top of a long stone staircase.",
  ghandruk: "One of Nepal's largest Gurung villages, with stone houses and slate roofs.",
  besisahar: "The starting town of the Annapurna Circuit, in the Marsyangdi valley.",
  chame: "The headquarters of Manang district, on the Marsyangdi River.",
  upperPisang: "An old village of stone houses and prayer flags facing Annapurna II.",
  manang: "The main village of the upper Marsyangdi, where trekkers stop to acclimatise.",
  yakKharka: "Summer pastures and a few lodges on the climb towards Thorong La.",
  thorongPhedi: "The lodges at the foot of Thorong La, the base for crossing the pass.",
  muktinath: "A temple complex sacred to Hindus and Buddhists, below Thorong La.",
  jomsom: "The main town of Mustang district, on the Kali Gandaki, with an airport.",
  shreeKharka: "A few lodges on the old grazing ground above Khangsar, on the way to Tilicho Lake.",
  tilichoBaseCamp: "The lodges below Tilicho Lake, reached across steep scree slopes.",
  kagbeni: "An old village of mud-brick houses at the edge of Upper Mustang, on the Kali Gandaki.",
};

const p = (text: string) => `<p>${text}</p>`;

/** Every day used by the trips below, each written once. */
const D = {
  arriveKathmandu: {
    title: "Arrival in Kathmandu (1,400 m)",
    elevation: "1,400 m",
    stay: "Kathmandu",
    place: PLACE.kathmandu,
    text: "Our team meets you at Tribhuvan International Airport and takes you to your hotel. The rest of the day is yours to rest or walk around Thamel. In the evening you meet your guide, who goes through the route day by day, checks your gear and collects the passport copies and photos needed for your trekking permits.",
  },
  arrivePokhara: {
    title: "Arrival in Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "We meet you at Pokhara International Airport or the tourist bus park and take you to your hotel in Lakeside. In the evening your guide goes through the route with you, checks your gear and collects the passport copies and photos needed for your trekking permits. On a clear evening, Machhapuchhre stands above the lake.",
  },
  driveToPokhara: {
    title: "Drive from Kathmandu (1,400 m) to Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "A tourist bus takes you west along the Trishuli and Marsyangdi rivers, past terraced hills and roadside towns, to Pokhara. The drive takes about seven hours, or you can add a 25-minute flight instead. In the evening, walk along Phewa Lake in Lakeside, where on a clear day Machhapuchhre stands above the town.",
  },
  kandeToPitamDeurali: {
    title: "Drive from Pokhara (822 m) to Kande (1,770 m) and Trek to Pitam Deurali (2,100 m)",
    elevation: "2,100 m",
    stay: "Pitam Deurali",
    place: PLACE.pitamDeurali,
    text: "An hour's drive brings you to Kande, where the trail climbs through farmland and forest to Australian Camp and on to Pitam Deurali. It is a short first day of about three hours on foot, which lets your legs settle in. From the ridge you get your first close look at Machhapuchhre, Annapurna South and Hiunchuli.",
  },
  pitamDeuraliToForestCamp: {
    title: "Trek from Pitam Deurali (2,100 m) to Forest Camp (2,600 m)",
    elevation: "2,600 m",
    stay: "Forest Camp",
    place: PLACE.forestCamp,
    text: "The trail leaves the main Annapurna routes and follows the Mardi Himal ridge north into the Annapurna Conservation Area. Most of the day is spent in rhododendron and oak forest, which flowers red and pink in March and April. The walk takes five to six hours, and the lodges at Forest Camp sit in a clearing among the trees.",
  },
  forestCampToHighCamp: {
    title: "Trek from Forest Camp (2,600 m) to High Camp (3,580 m)",
    elevation: "3,580 m",
    stay: "High Camp",
    place: PLACE.highCamp,
    text: "You climb through moss-covered forest to Low Camp, where Machhapuchhre appears close above the trees, then out onto the open ridge at Badal Danda. Above the tree line the trail follows the crest of the ridge to High Camp. Expect six to seven hours of walking and a cold night, with Annapurna South and Hiunchuli in view from the lodges.",
  },
  mardiBaseCampToBadalDanda: {
    title: "Hike from High Camp (3,580 m) to Mardi Himal Base Camp (4,500 m) and Trek Back to Badal Danda (3,210 m)",
    elevation: "3,210 m",
    stay: "Badal Danda",
    place: PLACE.badalDanda,
    text: "An early start, usually before dawn, takes you up the ridge past the upper viewpoint to Mardi Himal Base Camp at 4,500 m, at the foot of Mardi Himal with Machhapuchhre rising behind it. After time at the top you walk back down through High Camp to Badal Danda. It is the longest day on the Mardi Himal section, about eight hours in all.",
  },
  badalDandaToSiding: {
    title: "Trek from Badal Danda (3,210 m) to Siding (1,280 m) and Drive to Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "A steep descent leaves the ridge and drops through forest and terraced fields to Siding, a Gurung village in the Mardi Khola valley. The walk takes four to five hours, and trekking poles help on the way down. A jeep then takes you along a rough road to Pokhara, about two to three hours, for a hot shower and a night by the lake.",
  },
  badalDandaToLandruk: {
    title: "Trek from Badal Danda (3,210 m) to Landruk (1,565 m)",
    elevation: "1,565 m",
    stay: "Landruk",
    place: PLACE.landruk,
    text: "Instead of descending to Siding, you retrace the ridge through Low Camp and Forest Camp, then take the forest trail down past Rest Camp to Landruk. It is a long downhill day of six to seven hours, so trekking poles help. Landruk is a Gurung village facing Ghandruk across the Modi Khola, with Annapurna South at the head of the valley.",
  },
  landrukToChhomrong: {
    title: "Trek from Landruk (1,565 m) to Chhomrong (2,170 m)",
    elevation: "2,170 m",
    stay: "Chhomrong",
    place: PLACE.chhomrong,
    text: "The trail follows the Modi Khola upstream to New Bridge, then climbs to Jhinu Danda and up a long stone staircase to Chhomrong. Allow six to seven hours, with the hardest climbing at the end. Chhomrong is the gateway to the Annapurna Sanctuary, and its lodges look straight across at Annapurna South and Machhapuchhre.",
  },
  chhomrongToBamboo: {
    title: "Trek from Chhomrong (2,170 m) to Bamboo (2,310 m)",
    elevation: "2,310 m",
    stay: "Bamboo",
    place: PLACE.bamboo,
    text: "Stone steps lead down to the Chhomrong Khola and up the other side to Sinuwa, where the trail enters the gorge of the Modi Khola. It continues through bamboo and rhododendron forest to the lodges at Bamboo. The day takes about five hours. Beyond Sinuwa the route has lodges for trekkers but no villages, so this is the last of village life until you come back.",
  },
  bambooToDeurali: {
    title: "Trek from Bamboo (2,310 m) to Deurali (3,230 m)",
    elevation: "3,230 m",
    stay: "Deurali",
    place: PLACE.deurali,
    text: "The trail climbs steadily up the gorge past Dovan and Himalaya, with waterfalls pouring down the far wall of the valley. Near Hinku Cave the forest thins and the valley begins to open. Five to six hours of walking bring you to Deurali. In late winter and spring this part of the gorge can carry avalanche risk, and your guide checks conditions with the lodges before going on.",
  },
  deuraliToAnnapurnaBaseCamp: {
    title: "Trek from Deurali (3,230 m) to Annapurna Base Camp (4,130 m) via Machhapuchhre Base Camp (3,700 m)",
    elevation: "4,130 m",
    stay: "Annapurna Base Camp",
    place: PLACE.abc,
    text: "The valley opens into the Annapurna Sanctuary at Machhapuchhre Base Camp, with the mountain's fishtail summit directly overhead. From there a gentle climb of about two hours across the basin brings you to Annapurna Base Camp, surrounded by Annapurna I, Annapurna South, Hiunchuli and Gangapurna. The day takes four to five hours, leaving time to watch the evening light on the peaks.",
  },
  annapurnaBaseCampToBamboo: {
    title: "Sunrise at Annapurna Base Camp (4,130 m) and Trek to Bamboo (2,310 m)",
    elevation: "2,310 m",
    stay: "Bamboo",
    place: PLACE.bamboo,
    text: "Get up early to watch the sun light the south face of Annapurna I and the ring of peaks around the Sanctuary. After breakfast you retrace your steps down the gorge past Machhapuchhre Base Camp, Deurali and Dovan to Bamboo. The day is mostly downhill and takes six to seven hours, so take it steadily on the steeper stone steps.",
  },
  bambooToJhinuDanda: {
    title: "Trek from Bamboo (2,310 m) to Jhinu Danda (1,780 m)",
    elevation: "1,780 m",
    stay: "Jhinu Danda",
    place: PLACE.jhinuDanda,
    text: "You climb back to Sinuwa, cross the Chhomrong Khola and climb the stone steps into Chhomrong, then descend steeply to Jhinu Danda. The day takes five to six hours. A path of about 20 minutes leads down to natural hot springs beside the Modi Khola, the best place on the whole trip to rest tired legs.",
  },
  jhinuDandaToPokhara: {
    title: "Trek from Jhinu Danda (1,780 m) to Siwai and Drive to Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "A walk of about two hours down the Modi Khola valley brings you to the road at Siwai. From there a jeep takes you via Nayapul back to Pokhara in about three hours. The afternoon is free for a boat on Phewa Lake, a massage or a well-earned rest in Lakeside.",
  },
  bambooToChhomrong: {
    title: "Trek from Bamboo (2,310 m) to Chhomrong (2,170 m)",
    elevation: "2,170 m",
    stay: "Chhomrong",
    place: PLACE.chhomrong,
    text: "A shorter day of three to four hours takes you back up to Sinuwa, down to the Chhomrong Khola and up the stone steps into Chhomrong. With the afternoon free, rest your legs, try one of the village bakeries and enjoy the view of Annapurna South and Machhapuchhre from the lodge terraces.",
  },
  chhomrongToTadapani: {
    title: "Trek from Chhomrong (2,170 m) to Tadapani (2,630 m)",
    elevation: "2,630 m",
    stay: "Tadapani",
    place: PLACE.tadapani,
    text: "Leaving the Sanctuary trail, you head west through Gurung farmland and then climb through rhododendron forest to Tadapani. The walk takes four to five hours. Tadapani sits in a clearing on the forested ridge, and at dawn the first light falls on Annapurna South, Hiunchuli and Machhapuchhre.",
  },
  tadapaniToGhorepani: {
    title: "Trek from Tadapani (2,630 m) to Ghorepani (2,860 m)",
    elevation: "2,860 m",
    stay: "Ghorepani",
    place: PLACE.ghorepani,
    text: "The trail runs through dense rhododendron forest past Banthanti and climbs to the Deurali pass (3,090 m) before dropping to Ghorepani. This stretch is at its best in spring, when the forest flowers. Allow five to six hours. From Ghorepani's lodges you look out at Dhaulagiri and the Annapurnas.",
  },
  poonHillToPokhara: {
    title: "Sunrise Hike to Poon Hill (3,210 m), Trek to Ulleri (2,020 m) and Drive to Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "Leave before dawn for the climb of about an hour to Poon Hill, where the sun rises on Dhaulagiri, Annapurna South, Machhapuchhre and the long line of peaks between them. Back in Ghorepani for breakfast, you descend through Nangethanti and Banthanti to Ulleri in three to four hours. A jeep then drives you to Pokhara in three to four hours.",
  },
  pokharaToUlleri: {
    title: "Drive from Pokhara (822 m) to Tikhedhunga (1,540 m) and Trek to Ulleri (2,020 m)",
    elevation: "2,020 m",
    stay: "Ulleri",
    place: PLACE.ulleri,
    text: "A drive of about three hours via Nayapul brings you to Tikhedhunga. From there a stone staircase of several thousand steps climbs to Ulleri, a Magar village with views down the valley and up to Annapurna South. The walk takes two to three hours; take it slowly and stop often.",
  },
  ulleriToGhorepani: {
    title: "Trek from Ulleri (2,020 m) to Ghorepani (2,860 m)",
    elevation: "2,860 m",
    stay: "Ghorepani",
    place: PLACE.ghorepani,
    text: "The trail climbs more gently now, through rhododendron and oak forest past Banthanti and Nangethanti, to Ghorepani. The walk takes four to five hours. In the afternoon you can wander through the village and watch the evening light on Dhaulagiri before an early night.",
  },
  poonHillToTadapani: {
    title: "Sunrise Hike to Poon Hill (3,210 m) and Trek to Tadapani (2,630 m)",
    elevation: "2,630 m",
    stay: "Tadapani",
    place: PLACE.tadapani,
    text: "An early climb of about an hour takes you to Poon Hill for sunrise over Dhaulagiri, Annapurna South and Machhapuchhre. After breakfast in Ghorepani, the trail climbs to the Deurali pass (3,090 m) and runs through rhododendron forest past Banthanti to Tadapani. The day takes five to six hours in all.",
  },
  tadapaniToGhandruk: {
    title: "Trek from Tadapani (2,630 m) to Ghandruk (1,940 m)",
    elevation: "1,940 m",
    stay: "Ghandruk",
    place: PLACE.ghandruk,
    text: "A descent of about three hours through forest and then terraced fields brings you to Ghandruk, one of the largest Gurung villages in Nepal. Spend the afternoon walking its stone lanes and visiting the Gurung museum, which shows the tools, clothes and customs of the people who live here.",
  },
  ghandrukToLandruk: {
    title: "Trek from Ghandruk (1,940 m) to Landruk (1,565 m)",
    elevation: "1,565 m",
    stay: "Landruk",
    place: PLACE.landruk,
    text: "The trail drops steeply to the Modi Khola, crosses the river and climbs the far side to Landruk, which faces Ghandruk across the valley. The walk takes three to four hours, leaving the afternoon free in the village and an early night before the climb to the Mardi Himal ridge.",
  },
  landrukToForestCamp: {
    title: "Trek from Landruk (1,565 m) to Forest Camp (2,600 m)",
    elevation: "2,600 m",
    stay: "Forest Camp",
    place: PLACE.forestCamp,
    text: "From Landruk the trail climbs steadily above the terraced fields and into the forest past Rest Camp, joining the Mardi Himal route at Forest Camp. It is five to six hours of climbing through rhododendron and oak on one of the quieter paths in the region, with few other trekkers.",
  },
  landrukToGhandruk: {
    title: "Trek from Landruk (1,565 m) to Ghandruk (1,940 m)",
    elevation: "1,940 m",
    stay: "Ghandruk",
    place: PLACE.ghandruk,
    text: "The trail drops to the Modi Khola, crosses it and climbs the far side to Ghandruk, a large Gurung village of stone houses and slate roofs facing Annapurna South and Machhapuchhre. The walk takes three to four hours. In the afternoon, visit the Gurung museum and walk through the old part of the village.",
  },
  ghandrukToPokhara: {
    title: "Trek from Ghandruk (1,940 m) to Kimche and Drive to Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "A walk of about an hour and a half down through terraced fields brings you to the road at Kimche. A jeep then takes you via Nayapul to Pokhara in about three hours, leaving the rest of the day free by the lake.",
  },
  kathmanduToBesisahar: {
    title: "Drive from Kathmandu (1,400 m) to Besisahar (760 m)",
    elevation: "760 m",
    stay: "Besisahar",
    place: PLACE.besisahar,
    text: "A drive of six to seven hours takes you west along the Trishuli River and then north up the Marsyangdi valley to Besisahar, the starting point of the Annapurna Circuit. The road passes rice terraces, suspension bridges and busy riverside towns. Your guide goes through the route with you in the evening.",
  },
  besisaharToChame: {
    title: "Drive from Besisahar (760 m) to Chame (2,670 m)",
    elevation: "2,670 m",
    stay: "Chame",
    place: PLACE.chame,
    text: "A jeep climbs the Marsyangdi valley on a rough mountain road through Jagat, Tal and Dharapani, where the valley turns west towards Manang. The drive takes six to seven hours and is bumpy in places. Chame, the headquarters of Manang district, has views of Lamjung Himal and Annapurna II.",
  },
  chameToUpperPisang: {
    title: "Trek from Chame (2,670 m) to Upper Pisang (3,300 m)",
    elevation: "3,300 m",
    stay: "Upper Pisang",
    place: PLACE.upperPisang,
    text: "The trail follows the Marsyangdi through pine forest and the apple orchards of Bhratang, past the huge curved rock face of Paungda Danda. The valley opens out as you reach Upper Pisang, an old village of stone houses and prayer flags facing Annapurna II. The walk takes five to six hours.",
  },
  upperPisangToManang: {
    title: "Trek from Upper Pisang (3,300 m) to Manang (3,540 m) via Ghyaru and Ngawal",
    elevation: "3,540 m",
    stay: "Manang",
    place: PLACE.manang,
    text: "The upper route climbs steeply to Ghyaru, then follows a high balcony trail through Ngawal with wide views of Annapurna II, Annapurna III and Gangapurna. It is harder than the valley path but better for acclimatisation. You drop to the valley floor and reach Manang after six to seven hours.",
  },
  manangAcclimatisation: {
    title: "Acclimatisation Day in Manang (3,540 m)",
    elevation: "3,540 m",
    stay: "Manang",
    place: PLACE.manang,
    text: "A rest day to let your body adjust before going higher. Your guide takes you on a short hike to a viewpoint above the village, such as Gangapurna Lake or Praken Gompa, so you climb high and sleep low. In the main seasons the Himalayan Rescue Association post in Manang gives afternoon talks on altitude sickness.",
  },
  manangToYakKharka: {
    title: "Trek from Manang (3,540 m) to Yak Kharka (4,050 m)",
    elevation: "4,050 m",
    stay: "Yak Kharka",
    place: PLACE.yakKharka,
    text: "The trail leaves the Marsyangdi and climbs into the Jarsang Khola valley past Gunsang, through dry pastures where yaks graze. It is a short day of three to four hours, kept short on purpose to help with acclimatisation. Yak Kharka has a few lodges and views of Gangapurna and Chulu West.",
  },
  yakKharkaToThorongPhedi: {
    title: "Trek from Yak Kharka (4,050 m) to Thorong Phedi (4,450 m)",
    elevation: "4,450 m",
    stay: "Thorong Phedi",
    place: PLACE.thorongPhedi,
    text: "You cross the river at Ledar, then follow a narrow trail along the valley side to Thorong Phedi at the foot of the pass, keeping an eye out for falling stones on one short stretch. The walk takes three to four hours. Rest and drink plenty of water this afternoon, as tomorrow starts very early.",
  },
  thorongLaToMuktinath: {
    title: "Cross Thorong La (5,416 m) and Trek to Muktinath (3,800 m)",
    elevation: "3,800 m",
    stay: "Muktinath",
    place: PLACE.muktinath,
    text: "Starting around 4 a.m., you climb past High Camp and up a long series of switchbacks to Thorong La, at 5,416 m the highest point of the trip. After photos at the prayer flags, a long, steep descent of about 1,600 m leads to Muktinath, a temple complex sacred to Hindus and Buddhists. Allow eight to nine hours.",
  },
  muktinathToJomsom: {
    title: "Drive from Muktinath (3,800 m) to Jomsom (2,720 m)",
    elevation: "2,720 m",
    stay: "Jomsom",
    place: PLACE.jomsom,
    text: "In the morning, visit the Muktinath temple and its 108 water spouts before driving down to Jomsom, about two hours by jeep. If time allows, stop at Kagbeni, an old village of mud-brick houses at the edge of Upper Mustang. The Kali Gandaki wind picks up in the afternoon, so mornings are the best time to be outside.",
  },
  jomsomToPokhara: {
    title: "Fly from Jomsom (2,720 m) to Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "A morning flight of about 25 minutes takes you between Dhaulagiri and the Annapurnas to Pokhara. Flights depend on the weather, so if yours is cancelled we drive to Pokhara instead, about eight hours. The rest of the day is free to rest by the lake before the Mardi Himal section begins.",
  },
  pokharaToKathmandu: {
    title: "Drive from Pokhara (822 m) to Kathmandu (1,400 m)",
    elevation: "1,400 m",
    stay: "Kathmandu",
    place: PLACE.kathmandu,
    text: "A tourist bus takes you back to Kathmandu along the Prithvi Highway in about seven hours, or you can add the 25-minute flight instead. The evening is free for shopping in Thamel or a last meal in the city with your guide.",
  },
  departKathmandu: {
    title: "Departure from Kathmandu (1,400 m)",
    elevation: "1,400 m",
    stay: "Tribhuvan International Airport",
    place: PLACE.airport,
    text: "Our team drives you to Tribhuvan International Airport in good time for your flight home. If you have a few extra days, we can arrange sightseeing in the Kathmandu Valley or another trek.",
  },
  departPokhara: {
    title: "Departure from Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "After breakfast we take you to Pokhara International Airport or the tourist bus park for your onward journey. If you have extra days, we can arrange paragliding, a boat on Phewa Lake or a walk up to the World Peace Pagoda.",
  },
  manangToShreeKharka: {
    title: "Trek from Manang (3,540 m) to Shree Kharka (4,060 m)",
    elevation: "4,060 m",
    stay: "Shree Kharka",
    place: PLACE.shreeKharka,
    text: "Leaving the main Circuit route, the trail follows the Marsyangdi west to Khangsar (3,734 m), a small village of stone houses and prayer flags, then climbs gently to the lodges at Shree Kharka. The walk takes four to five hours, with Gangapurna and the Annapurnas behind you and the Tilicho valley opening ahead.",
  },
  shreeKharkaToTilichoBaseCamp: {
    title: "Trek from Shree Kharka (4,060 m) to Tilicho Base Camp (4,150 m)",
    elevation: "4,150 m",
    stay: "Tilicho Base Camp",
    place: PLACE.tilichoBaseCamp,
    text: "A short but serious day: the trail is cut into steep, loose scree slopes above the gorge, a known landslide area where you keep moving, stay close to your guide and do not stop below the cliffs. The walk takes three to four hours. The afternoon is free to rest at Tilicho Base Camp before an early start.",
  },
  tilichoLakeToShreeKharka: {
    title: "Hike from Tilicho Base Camp (4,150 m) to Tilicho Lake (4,919 m) and Trek Back to Shree Kharka (4,060 m)",
    elevation: "4,060 m",
    stay: "Shree Kharka",
    place: PLACE.shreeKharka,
    text: "Start before dawn for the steep zigzag climb of three to four hours to Tilicho Lake, one of the highest lakes in the world, lying below the ice cliffs of Tilicho Peak (7,134 m). After time at the shore you walk back down to base camp and across the scree to Shree Kharka. It is a long day of seven to eight hours.",
  },
  shreeKharkaToManang: {
    title: "Trek from Shree Kharka (4,060 m) to Manang (3,540 m)",
    elevation: "3,540 m",
    stay: "Manang",
    place: PLACE.manang,
    text: "An easy walk back down through Khangsar to Manang, about four hours. With the afternoon free, enjoy the bakeries, visit the old monastery above the village, or simply rest after the high days around Tilicho Lake.",
  },
  shreeKharkaToYakKharka: {
    title: "Trek from Shree Kharka (4,060 m) to Yak Kharka (4,050 m)",
    elevation: "4,050 m",
    stay: "Yak Kharka",
    place: PLACE.yakKharka,
    text: "Instead of going back to Manang, you climb out of the Khangsar valley and follow a high trail across the hillside above the Marsyangdi to join the Thorong La route at Yak Kharka. The walk takes about six hours, with wide views of Gangapurna, Annapurna III and the Chulu peaks.",
  },
  manangToBesisahar: {
    title: "Drive from Manang (3,540 m) to Besisahar (760 m)",
    elevation: "760 m",
    stay: "Besisahar",
    place: PLACE.besisahar,
    text: "A jeep takes you back down the Marsyangdi valley through Pisang, Chame and Dharapani to Besisahar. The road is rough and the drive takes eight to nine hours, but it passes through every climate on the way, from the dry upper valley to the rice terraces of Lamjung.",
  },
  besisaharToPokhara: {
    title: "Drive from Besisahar (760 m) to Pokhara (822 m)",
    elevation: "822 m",
    stay: "Pokhara",
    place: PLACE.pokhara,
    text: "A drive of four to five hours brings you to Pokhara. The rest of the day is free to rest by Phewa Lake, do some laundry and get ready for the Mardi Himal section of the trip.",
  },
  pokharaToJomsomToKagbeni: {
    title: "Fly from Pokhara (822 m) to Jomsom (2,720 m) and Trek to Kagbeni (2,800 m)",
    elevation: "2,800 m",
    stay: "Kagbeni",
    place: PLACE.kagbeni,
    text: "An early flight of about 25 minutes takes you between Dhaulagiri and the Annapurnas to Jomsom. From there you walk up the wide, stony bed of the Kali Gandaki to Kagbeni, about three hours, arriving before the afternoon wind rises. Kagbeni is an old village of mud-brick houses and narrow lanes around a red-walled monastery, at the edge of Upper Mustang.",
  },
  kagbeniToMuktinath: {
    title: "Trek from Kagbeni (2,800 m) to Muktinath (3,800 m)",
    elevation: "3,800 m",
    stay: "Muktinath",
    place: PLACE.muktinath,
    text: "The trail climbs out of the Kali Gandaki valley past Khingar and Jharkot, an old village with a ruined fort and a monastery, to Muktinath. The walk takes four to five hours. In the afternoon, visit the temple with its 108 water spouts and the shrine of Jwala Mai, where a natural gas flame burns beside a spring.",
  },
  muktinathToJomsomViaLubra: {
    title: "Trek from Muktinath (3,800 m) to Jomsom (2,720 m) via Lubra",
    elevation: "2,720 m",
    stay: "Jomsom",
    place: PLACE.jomsom,
    text: "Leaving the road behind, a quieter trail crosses a high ridge and drops into the Panda Khola valley to Lubra, one of the last villages in Nepal that follow the Bon religion. From there you follow the river down to the Kali Gandaki and Jomsom. The walk takes five to six hours; start early to beat the wind.",
  },
  chhomrongToGhandruk: {
    title: "Trek from Chhomrong (2,170 m) to Ghandruk (1,940 m)",
    elevation: "1,940 m",
    stay: "Ghandruk",
    place: PLACE.ghandruk,
    text: "The trail leaves Chhomrong to the south-west, crosses a forested ridge and descends through Gurung farmland to Ghandruk, about five to six hours. In the afternoon, walk the village's stone lanes and visit the Gurung museum, which shows the tools, clothes and customs of the people who live here.",
  },
} satisfies Record<string, Day>;

/** The Mardi Himal ridge, from Pokhara up to Badal Danda: shared by every trip. */
const MARDI_UP = [D.kandeToPitamDeurali, D.pitamDeuraliToForestCamp, D.forestCampToHighCamp, D.mardiBaseCampToBadalDanda];
/** From the ridge into the Annapurna Sanctuary and back down to Bamboo. */
const TO_SANCTUARY = [
  D.badalDandaToLandruk,
  D.landrukToChhomrong,
  D.chhomrongToBamboo,
  D.bambooToDeurali,
  D.deuraliToAnnapurnaBaseCamp,
  D.annapurnaBaseCampToBamboo,
];

type Combo = {
  slug: string;
  title: string;
  price: number;
  difficulty: "moderate" | "challenging";
  maxAltitude: number;
  heroImage: string;
  days: Day[];
  /** Days with a porter, for the add-on price. */
  porterDays: number;
  /** Add-on flights between Kathmandu and Pokhara. */
  flights: ("to-pokhara" | "to-kathmandu")[];
  overview: [string, string];
  highlights: [string, string][];
  altitude: string;
  inclusions: string[];
  exclusions: string[];
  faq: { hard: string; experience: string; altitude: string; insureTo: string; season?: string; changes: string };
  meta: { title: string; description: string; keywords: string; tags: string };
  similar: string[];
};

const PERMITS = "All required trekking permits (Annapurna Conservation Area Permit and TIMS card).";
const COMMON_INCLUDED = [
  "Accommodation in local teahouses during the trek.",
  PERMITS,
  "A licensed, English-speaking trekking guide, with their food, lodging, wages and insurance.",
  "Three meals a day (breakfast, lunch and dinner) during the trek.",
  "A trekking map of the route.",
  "A first aid kit carried by your guide.",
  "All government taxes and service charges.",
];
const KATHMANDU_INCLUDED = [
  "Airport pickup and drop-off in Kathmandu.",
  "Tourist bus between Kathmandu and Pokhara as per the itinerary.",
  "Hotel accommodation in Kathmandu and Pokhara on a twin-sharing basis with breakfast.",
];
const COMMON_EXCLUDED = [
  "Travel insurance, including emergency helicopter evacuation.",
  "Personal trekking equipment and clothing.",
  "Porter services (available as an add-on).",
  "Snacks, bottled water, hot showers, Wi-Fi, device charging, and alcoholic or soft drinks.",
  "Personal expenses such as laundry, phone calls and souvenirs.",
  "Tips for your guide, porter and drivers.",
  "Extra accommodation, transport or other costs caused by weather, flight cancellations, illness or anything else beyond our control.",
];
const KATHMANDU_EXCLUDED = [
  "International flights to and from Nepal.",
  "Nepal entry visa fees.",
  "Lunch and dinner in Kathmandu and Pokhara.",
];

const COMBOS: Combo[] = [
  {
    slug: "mardi-himal-trek-with-annapurna-base-camp",
    title: "Mardi Himal Trek with Annapurna Base Camp",
    price: 825,
    difficulty: "moderate",
    maxAltitude: 4500,
    heroImage: "mardi-treks/home-hero/trekkers-below-annapurna-south",
    days: [
      D.arriveKathmandu,
      D.driveToPokhara,
      ...MARDI_UP,
      ...TO_SANCTUARY,
      D.bambooToJhinuDanda,
      D.jhinuDandaToPokhara,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 12,
    flights: ["to-pokhara", "to-kathmandu"],
    overview: [
      "The Mardi Himal Trek with Annapurna Base Camp joins two of the finest walks in the Annapurna region in one 16-day trip. You start on the quiet Mardi Himal ridge, climbing from rhododendron forest onto open grassland and up to Mardi Himal Base Camp at 4,500 m, beneath Machhapuchhre.",
      "From the ridge you descend to the Gurung villages of Landruk and Chhomrong and follow the Modi Khola gorge into the Annapurna Sanctuary, where Annapurna Base Camp (4,130 m) sits in a ring of peaks led by Annapurna I. Having already been to 4,500 m, you reach the Sanctuary well acclimatised, and you finish with a soak in the hot springs at Jhinu Danda.",
    ],
    highlights: [
      ["Two base camps in one trip", "Stand at Mardi Himal Base Camp (4,500 m) and sleep at Annapurna Base Camp (4,130 m), with Machhapuchhre in view from both."],
      ["The Mardi Himal ridge", "Walk above the tree line on a grassy ridge that sees far fewer trekkers than the main Annapurna routes."],
      ["The Annapurna Sanctuary", "Wake up at Annapurna Base Camp surrounded by Annapurna I, Annapurna South, Hiunchuli and Gangapurna."],
      ["Gurung villages", "Stay in Landruk and Chhomrong, and see how the communities along the trail live and farm."],
      ["Hot springs at Jhinu Danda", "Rest in natural hot pools beside the Modi Khola on the way out."],
    ],
    altitude:
      "The highest point is Mardi Himal Base Camp at 4,500 m, and the highest night is at Annapurna Base Camp (4,130 m). Because you climb the Mardi Himal ridge first and come back down before heading into the Sanctuary, your body has time to adjust before the second climb. Walk at a steady pace, drink plenty of water and tell your guide straight away about headaches, nausea or dizziness; going down is the cure, and on this route it is always close.",
    inclusions: [
      ...KATHMANDU_INCLUDED,
      "Private transport from Pokhara to Kande, and from Siwai back to Pokhara.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "It is a moderate trek. Most days involve five to seven hours of walking with long stone staircases, especially around Chhomrong, and the day to Mardi Himal Base Camp is steep and long. You do not need climbing skills, but you should be able to walk uphill for several hours a day, many days in a row.",
      experience: "No, but it helps. If you are new to trekking, train for two months beforehand with long walks, stair climbs and day hikes carrying a daypack. Some experience of multi-day walking makes the long descents much easier.",
      altitude: "The trip goes no higher than 4,500 m, and you sleep at Annapurna Base Camp (4,130 m) only after reaching 4,500 m on the Mardi Himal ridge and coming back down. Your guide watches for signs of altitude sickness and will descend with you if needed. Tell them early about headaches, nausea, loss of appetite or dizziness.",
      insureTo: "4,500 m",
      changes: "Yes. We can add a rest day, start and finish in Pokhara instead of Kathmandu, fly between Kathmandu and Pokhara, or visit the Sanctuary first and Mardi Himal second. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal Trek with Annapurna Base Camp | 16 Days",
      description: "Walk the Mardi Himal ridge to 4,500 m, then the Modi Khola gorge to Annapurna Base Camp, on a 16-day guided trek from Kathmandu with Mardi Treks.",
      keywords: "Mardi Himal Trek with Annapurna Base Camp, Mardi Himal and ABC Trek, Mardi Himal ABC Trek, Annapurna Base Camp Trek, Mardi Himal Trek, Annapurna Sanctuary Trek, Mardi Himal ABC itinerary",
      tags: "Mardi Himal Trek, Annapurna Base Camp, Annapurna Region, Annapurna Sanctuary, Tea House Trek, Guided Trek, Pokhara Trek",
    },
    similar: ["mardi-himal-trek-with-annapurna-base-camp-and-poon-hill", "mardi-himal-trek-with-annapurna-base-camp-from-pokhara", "mardi-himal-trek"],
  },
  {
    slug: "mardi-himal-trek-with-annapurna-base-camp-and-poon-hill",
    title: "Mardi Himal Trek with Annapurna Base Camp and Poon Hill",
    price: 925,
    difficulty: "moderate",
    maxAltitude: 4500,
    heroImage: "mardi-treks/home-hero/machhapuchhre-sunset-from-high-camp",
    days: [
      D.arriveKathmandu,
      D.driveToPokhara,
      ...MARDI_UP,
      ...TO_SANCTUARY,
      D.bambooToChhomrong,
      D.chhomrongToTadapani,
      D.tadapaniToGhorepani,
      D.poonHillToPokhara,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 14,
    flights: ["to-pokhara", "to-kathmandu"],
    overview: [
      "This 18-day trek links three of the Annapurna region's best-known walks: the Mardi Himal ridge, the Annapurna Sanctuary and the Poon Hill viewpoint. It starts on the quiet Mardi Himal trail to Mardi Himal Base Camp (4,500 m), then crosses to Chhomrong and follows the Modi Khola gorge to Annapurna Base Camp (4,130 m).",
      "On the way out you leave the gorge for the forested ridge to Tadapani and Ghorepani, and finish with sunrise from Poon Hill (3,210 m) over Dhaulagiri and the Annapurnas. Along the way you stay in Gurung and Magar villages, walk through long stretches of rhododendron forest, and see Machhapuchhre from almost every side.",
    ],
    highlights: [
      ["Three viewpoints in one trip", "Mardi Himal Base Camp (4,500 m), Annapurna Base Camp (4,130 m) and Poon Hill (3,210 m), each with a different view of the Annapurnas."],
      ["Sunrise from Poon Hill", "Watch the sun come up over Dhaulagiri, Annapurna South and Machhapuchhre from the region's most famous viewpoint."],
      ["The Annapurna Sanctuary", "Sleep at Annapurna Base Camp, in a basin ringed by Annapurna I, Annapurna South, Hiunchuli and Gangapurna."],
      ["Rhododendron forest", "Between Tadapani and Ghorepani the trail runs through forest that flowers red and pink in spring."],
      ["Gurung and Magar villages", "Stay in Landruk, Chhomrong and Ghorepani, and meet the communities who live along the trail."],
    ],
    altitude:
      "The highest point is Mardi Himal Base Camp at 4,500 m, and the highest night is at Annapurna Base Camp (4,130 m). The Mardi Himal section comes first, so you are already used to the height when you walk into the Sanctuary, and the Poon Hill section that follows stays below 3,300 m. Walk at a steady pace, drink plenty of water and tell your guide straight away about headaches, nausea or dizziness.",
    inclusions: [
      ...KATHMANDU_INCLUDED,
      "Private transport from Pokhara to Kande, and from Ulleri back to Pokhara.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "A moderate but long trek: 14 days on the trail, most with five to seven hours of walking and many stone staircases. The days to Mardi Himal Base Camp and Annapurna Base Camp are the hardest. Good general fitness matters more than experience.",
      experience: "No, but it helps. Train for two months beforehand with long walks, stair climbs and day hikes carrying a daypack. Previous multi-day walking makes the long run of trekking days easier.",
      altitude: "The trip goes no higher than 4,500 m, and you sleep at Annapurna Base Camp (4,130 m) only after reaching 4,500 m on the Mardi Himal ridge and coming back down. Your guide watches for signs of altitude sickness and will descend with you if needed. Tell them early about headaches, nausea, loss of appetite or dizziness.",
      insureTo: "4,500 m",
      changes: "Yes. We can drop Poon Hill or Mardi Himal to shorten the trip, add rest days, or start and finish in Pokhara. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal, Annapurna Base Camp & Poon Hill Trek | 18 Days",
      description: "One 18-day trek to Mardi Himal Base Camp, Annapurna Base Camp and Poon Hill, with local guides from Pokhara. Itinerary, prices and FAQs.",
      keywords: "Mardi Himal Trek with Annapurna Base Camp and Poon Hill, Mardi Himal ABC Poon Hill Trek, Mardi Himal and Poon Hill, Annapurna Base Camp and Poon Hill Trek, Mardi Himal Trek",
      tags: "Mardi Himal Trek, Annapurna Base Camp, Poon Hill, Annapurna Region, Tea House Trek, Guided Trek, Pokhara Trek",
    },
    similar: ["mardi-himal-trek-with-annapurna-base-camp", "mardi-himal-trek-with-poon-hill", "mardi-himal-trek"],
  },
  {
    slug: "mardi-himal-trek-with-annapurna-circuit",
    title: "Mardi Himal Trek with Annapurna Circuit",
    price: 1150,
    difficulty: "challenging",
    maxAltitude: 5416,
    heroImage: "mardi-treks/home-hero/snow-ridge-mardi-himal-base-camp",
    days: [
      D.arriveKathmandu,
      D.kathmanduToBesisahar,
      D.besisaharToChame,
      D.chameToUpperPisang,
      D.upperPisangToManang,
      D.manangAcclimatisation,
      D.manangToYakKharka,
      D.yakKharkaToThorongPhedi,
      D.thorongLaToMuktinath,
      D.muktinathToJomsom,
      D.jomsomToPokhara,
      ...MARDI_UP,
      D.badalDandaToSiding,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 12,
    flights: ["to-kathmandu"],
    overview: [
      "This 18-day trip combines the Annapurna Circuit's crossing of Thorong La (5,416 m) with the Mardi Himal ridge. You drive up the Marsyangdi valley to Chame, walk through Pisang and Manang to acclimatise, and cross the pass to Muktinath, a temple complex sacred to Hindus and Buddhists.",
      "From Jomsom you fly to Pokhara, then walk the Mardi Himal trail to Mardi Himal Base Camp (4,500 m), below Machhapuchhre. After the Circuit you are well acclimatised, so the Mardi Himal section is an easy way to see the south side of the Annapurnas up close before heading home.",
    ],
    highlights: [
      ["Cross Thorong La (5,416 m)", "Climb one of the highest trekking passes in Nepal, between the Marsyangdi and Kali Gandaki valleys."],
      ["Manang and the upper Marsyangdi", "Walk through Tibetan-style villages, past prayer walls and monasteries, beneath Annapurna II, III and Gangapurna."],
      ["Muktinath and the Kali Gandaki", "Visit the Muktinath temples and the old village of Kagbeni, in one of the world's deepest gorges."],
      ["Mountain flight from Jomsom", "Fly between Dhaulagiri and the Annapurnas from Jomsom to Pokhara."],
      ["Mardi Himal Base Camp", "Finish on the quiet Mardi Himal ridge, with Machhapuchhre close overhead."],
    ],
    altitude:
      "Thorong La (5,416 m) is the highest point of the trip, and you sleep at Thorong Phedi (4,450 m) the night before. The route climbs gradually from Chame and includes a rest day in Manang, with short days to Yak Kharka and Thorong Phedi so your body can keep up. Tell your guide straight away about headaches, nausea, loss of appetite or dizziness. By the time you reach the Mardi Himal ridge you are well acclimatised.",
    inclusions: [
      "Airport pickup and drop-off in Kathmandu.",
      "Hotel accommodation in Kathmandu and Pokhara on a twin-sharing basis with breakfast.",
      "Transport from Kathmandu to Besisahar, and a shared jeep from Besisahar to Chame.",
      "Jeep from Muktinath to Jomsom.",
      "Flight from Jomsom to Pokhara for you and your guide.",
      "Private transport from Pokhara to Kande, and from Siding back to Pokhara.",
      "Tourist bus from Pokhara to Kathmandu.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "A challenging trek. The day over Thorong La takes eight to nine hours at high altitude, starting before dawn in the cold, and several nights are spent above 4,000 m. You do not need technical skills, but you should be fit, used to long days on foot, and ideally have trekked before.",
      experience: "Previous trekking experience is strongly recommended, ideally a multi-day trek above 3,000 m. Train for two to three months beforehand with long hill walks and stair climbs carrying a daypack.",
      altitude: "Thorong La at 5,416 m is the highest point, and you sleep at Thorong Phedi (4,450 m) the night before. The itinerary climbs gradually and includes a rest day in Manang. Your guide checks on you every day and will turn back with you if needed. If heavy snow closes the pass, we wait a day or change the plan with you.",
      insureTo: "5,500 m",
      season: "Thorong La is usually crossed from March to May and from October to early December; heavy snow can close it in winter.",
      changes: "Yes. We can add a second acclimatisation day, drive from Jomsom instead of flying, or start the Circuit lower down and walk more of the Marsyangdi valley. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal Trek with Annapurna Circuit | 18 Days",
      description: "Cross Thorong La (5,416 m) on the Annapurna Circuit, fly from Jomsom to Pokhara and finish at Mardi Himal Base Camp. An 18-day guided trek.",
      keywords: "Mardi Himal Trek with Annapurna Circuit, Annapurna Circuit and Mardi Himal Trek, Annapurna Circuit Trek, Thorong La Pass, Mardi Himal Trek, Manang, Muktinath",
      tags: "Mardi Himal Trek, Annapurna Circuit, Thorong La, Annapurna Region, Challenging Trek, Tea House Trek, Guided Trek",
    },
    similar: ["mardi-himal-trek-with-annapurna-base-camp", "mardi-himal-trek"],
  },
  {
    slug: "mardi-himal-trek-with-poon-hill",
    title: "Mardi Himal Trek with Poon Hill",
    price: 675,
    difficulty: "moderate",
    maxAltitude: 4500,
    heroImage: "mardi-treks/home-hero/ridge-trail-to-machhapuchhre",
    days: [
      D.arriveKathmandu,
      D.driveToPokhara,
      D.pokharaToUlleri,
      D.ulleriToGhorepani,
      D.poonHillToTadapani,
      D.tadapaniToGhandruk,
      D.ghandrukToLandruk,
      D.landrukToForestCamp,
      D.forestCampToHighCamp,
      D.mardiBaseCampToBadalDanda,
      D.badalDandaToSiding,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 9,
    flights: ["to-pokhara", "to-kathmandu"],
    overview: [
      "This 13-day trek pairs the sunrise view from Poon Hill with the quieter Mardi Himal ridge. You climb the stone steps to Ulleri and walk through the forest to Ghorepani, watch the sun rise over Dhaulagiri and the Annapurnas from Poon Hill (3,210 m), and cross through Tadapani to the Gurung villages of Ghandruk and Landruk.",
      "From Landruk you climb into the forest to join the Mardi Himal trail, walk up the ridge above the tree line and reach Mardi Himal Base Camp at 4,500 m, below Machhapuchhre. It is a varied trip that never strays far from Pokhara, with a new view of the Annapurnas almost every day.",
    ],
    highlights: [
      ["Sunrise from Poon Hill", "Watch the sun come up over Dhaulagiri, Annapurna South and Machhapuchhre from the region's most famous viewpoint."],
      ["Rhododendron forest", "Walk from Ghorepani to Tadapani through forest that flowers red and pink in spring."],
      ["Ghandruk and Landruk", "Stay in two Gurung villages facing each other across the Modi Khola, and visit the Gurung museum."],
      ["The Mardi Himal ridge", "Climb above the tree line onto a grassy ridge that sees far fewer trekkers than the main routes."],
      ["Mardi Himal Base Camp", "Reach 4,500 m at the foot of Mardi Himal, with Machhapuchhre close overhead."],
    ],
    altitude:
      "The highest point is Mardi Himal Base Camp at 4,500 m, and the highest night is at High Camp (3,580 m). The Poon Hill section stays below 3,300 m, giving your body a week to adjust before the climb up the Mardi Himal ridge. Walk at a steady pace, drink plenty of water and tell your guide straight away about headaches, nausea or dizziness.",
    inclusions: [
      ...KATHMANDU_INCLUDED,
      "Private transport from Pokhara to Tikhedhunga, and from Siding back to Pokhara.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "A moderate trek. The stone steps to Ulleri and the climb from Landruk to Forest Camp are steep, and the day to Mardi Himal Base Camp is long. Most days are five to six hours on foot.",
      experience: "No. Regular walkers in good health manage it well. Train for six to eight weeks beforehand with long walks, stair climbs and day hikes carrying a daypack.",
      altitude: "The trip goes no higher than 4,500 m, and the highest night is at High Camp (3,580 m). The first week stays below 3,300 m, which helps you adjust. Your guide watches for signs of altitude sickness and will descend with you if needed.",
      insureTo: "4,500 m",
      changes: "Yes. We can add a rest day in Ghandruk, start and finish in Pokhara, or drop the Poon Hill section to make the trip shorter. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal Trek with Poon Hill | 13 Days",
      description: "Sunrise from Poon Hill, the Gurung villages of Ghandruk and Landruk, and Mardi Himal Base Camp (4,500 m) on one 13-day guided trek.",
      keywords: "Mardi Himal Trek with Poon Hill, Poon Hill and Mardi Himal Trek, Ghorepani Poon Hill Trek, Mardi Himal Trek, Ghandruk, Annapurna Trek",
      tags: "Mardi Himal Trek, Poon Hill, Ghorepani, Ghandruk, Annapurna Region, Tea House Trek, Guided Trek",
    },
    similar: ["mardi-himal-trek-with-ghandruk-village", "mardi-himal-trek-with-annapurna-base-camp-and-poon-hill", "mardi-himal-trek"],
  },
  {
    slug: "mardi-himal-trek-with-annapurna-base-camp-from-pokhara",
    title: "Mardi Himal Trek with Annapurna Base Camp from Pokhara",
    price: 725,
    difficulty: "moderate",
    maxAltitude: 4500,
    heroImage: "mardi-treks/home-hero/high-camp-below-machhapuchhre",
    days: [D.arrivePokhara, ...MARDI_UP, ...TO_SANCTUARY, D.bambooToJhinuDanda, D.jhinuDandaToPokhara, D.departPokhara],
    porterDays: 12,
    flights: [],
    overview: [
      "The Mardi Himal Trek with Annapurna Base Camp, starting and finishing in Pokhara for trekkers who are already there or fly straight in. In 14 days you walk the Mardi Himal ridge to Mardi Himal Base Camp (4,500 m), cross to Landruk and Chhomrong, and follow the Modi Khola gorge to Annapurna Base Camp (4,130 m).",
      "Starting in Pokhara saves the two long bus days to and from Kathmandu, leaving all your time for the mountains. The trip ends with the hot springs at Jhinu Danda and a short drive back to Lakeside.",
    ],
    highlights: [
      ["Two base camps in one trip", "Stand at Mardi Himal Base Camp (4,500 m) and sleep at Annapurna Base Camp (4,130 m), with Machhapuchhre in view from both."],
      ["Starts and ends in Pokhara", "No long bus rides to and from Kathmandu: every day after arrival is spent in the Annapurna region."],
      ["The Annapurna Sanctuary", "Wake up at Annapurna Base Camp surrounded by Annapurna I, Annapurna South, Hiunchuli and Gangapurna."],
      ["Gurung villages", "Stay in Landruk and Chhomrong, and see how the communities along the trail live and farm."],
      ["Hot springs at Jhinu Danda", "Rest in natural hot pools beside the Modi Khola on the way out."],
    ],
    altitude:
      "The highest point is Mardi Himal Base Camp at 4,500 m, and the highest night is at Annapurna Base Camp (4,130 m). You climb the Mardi Himal ridge first and come back down before heading into the Sanctuary, so your body has time to adjust before the second climb. Walk at a steady pace, drink plenty of water and tell your guide straight away about headaches, nausea or dizziness.",
    inclusions: [
      "Pickup and drop-off at Pokhara airport or the tourist bus park.",
      "Hotel accommodation in Pokhara on a twin-sharing basis with breakfast.",
      "Private transport from Pokhara to Kande, and from Siwai back to Pokhara.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [
      "Travel to and from Pokhara.",
      "Nepal entry visa fees.",
      "Lunch and dinner in Pokhara.",
      ...COMMON_EXCLUDED,
    ],
    faq: {
      hard: "It is a moderate trek. Most days involve five to seven hours of walking with long stone staircases, especially around Chhomrong, and the day to Mardi Himal Base Camp is steep and long. You do not need climbing skills, but you should be able to walk uphill for several hours a day, many days in a row.",
      experience: "No, but it helps. If you are new to trekking, train for two months beforehand with long walks, stair climbs and day hikes carrying a daypack.",
      altitude: "The trip goes no higher than 4,500 m, and you sleep at Annapurna Base Camp (4,130 m) only after reaching 4,500 m on the Mardi Himal ridge and coming back down. Your guide watches for signs of altitude sickness and will descend with you if needed. Tell them early about headaches, nausea, loss of appetite or dizziness.",
      insureTo: "4,500 m",
      changes: "Yes. We can add a rest day, add nights in Pokhara, or visit the Sanctuary first and Mardi Himal second. If you are arriving from Kathmandu, we can book your bus or flight. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal & Annapurna Base Camp from Pokhara | 14 Days",
      description: "A 14-day trek from Pokhara to Mardi Himal Base Camp and Annapurna Base Camp, with no bus days to Kathmandu. Local guides, teahouses and permits included.",
      keywords: "Mardi Himal Trek with Annapurna Base Camp from Pokhara, Mardi Himal ABC Trek from Pokhara, Annapurna Base Camp Trek from Pokhara, Mardi Himal Trek from Pokhara",
      tags: "Mardi Himal Trek, Annapurna Base Camp, Pokhara Trek, Annapurna Region, Tea House Trek, Guided Trek",
    },
    similar: ["mardi-himal-trek-with-annapurna-base-camp", "mardi-himal-trek-from-pokhara"],
  },
  {
    slug: "mardi-himal-trek-with-ghandruk-village",
    title: "Mardi Himal Trek with Ghandruk Village",
    price: 575,
    difficulty: "moderate",
    maxAltitude: 4500,
    heroImage: "mardi-treks/czfysbronavg88p0jpmu",
    days: [
      D.arriveKathmandu,
      D.driveToPokhara,
      ...MARDI_UP,
      D.badalDandaToLandruk,
      D.landrukToGhandruk,
      D.ghandrukToPokhara,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 7,
    flights: ["to-pokhara", "to-kathmandu"],
    overview: [
      "This 11-day trek adds two Gurung villages to the Mardi Himal Trek. You walk the Mardi Himal ridge from Kande to Mardi Himal Base Camp (4,500 m), then instead of descending to Siding you take the forest trail down to Landruk.",
      "From Landruk you cross the Modi Khola to Ghandruk, one of the largest Gurung villages in Nepal, with stone houses, slate roofs and a small museum of Gurung life. It suits trekkers who want the mountain views of Mardi Himal and a slower day or two among the people who live below them.",
    ],
    highlights: [
      ["Mardi Himal Base Camp", "Reach 4,500 m at the foot of Mardi Himal, with Machhapuchhre close overhead."],
      ["The Mardi Himal ridge", "Walk above the tree line on a grassy ridge that sees far fewer trekkers than the main routes."],
      ["Ghandruk", "Spend a night in one of Nepal's largest Gurung villages and visit its museum of Gurung life."],
      ["Landruk and the Modi Khola", "Cross the valley between two Gurung villages that face each other below Annapurna South."],
      ["Rhododendron and oak forest", "Walk through forest that flowers red and pink in March and April."],
    ],
    altitude:
      "The highest point is Mardi Himal Base Camp at 4,500 m, and the highest night is at High Camp (3,580 m). You climb gradually over three days before the base camp hike and come straight back down afterwards. Walk at a steady pace, drink plenty of water and tell your guide straight away about headaches, nausea or dizziness.",
    inclusions: [
      ...KATHMANDU_INCLUDED,
      "Private transport from Pokhara to Kande, and from Kimche back to Pokhara.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "A moderate trek, with five to seven hours of walking most days. The hike to Mardi Himal Base Camp is the hardest day, and the descent from the ridge to Landruk is long and steep.",
      experience: "No. Regular walkers in good health manage it well. Train for six to eight weeks beforehand with long walks, stair climbs and day hikes carrying a daypack.",
      altitude: "The trip goes no higher than 4,500 m, and the highest night is at High Camp (3,580 m). Your guide watches for signs of altitude sickness and will descend with you if needed. Tell them early about headaches, nausea, loss of appetite or dizziness.",
      insureTo: "4,500 m",
      changes: "Yes. We can add a night in Ghandruk, start and finish in Pokhara, or fly between Kathmandu and Pokhara. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal Trek with Ghandruk Village | 11 Days",
      description: "Mardi Himal Base Camp (4,500 m) and the Gurung villages of Landruk and Ghandruk on an 11-day guided trek from Kathmandu.",
      keywords: "Mardi Himal Trek with Ghandruk, Mardi Himal and Ghandruk Trek, Ghandruk Village Trek, Mardi Himal Trek, Landruk, Annapurna Trek",
      tags: "Mardi Himal Trek, Ghandruk, Landruk, Annapurna Region, Cultural Trek, Tea House Trek, Guided Trek",
    },
    similar: ["mardi-himal-trek-with-poon-hill", "mardi-himal-trek"],
  },
  {
    slug: "mardi-himal-trek-with-tilicho-lake",
    title: "Mardi Himal Trek with Tilicho Lake",
    price: 1125,
    difficulty: "challenging",
    maxAltitude: 4919,
    heroImage: "mardi-treks/bvdyagfqa4z7g3xxczzf",
    days: [
      D.arriveKathmandu,
      D.kathmanduToBesisahar,
      D.besisaharToChame,
      D.chameToUpperPisang,
      D.upperPisangToManang,
      D.manangAcclimatisation,
      D.manangToShreeKharka,
      D.shreeKharkaToTilichoBaseCamp,
      D.tilichoLakeToShreeKharka,
      D.shreeKharkaToManang,
      D.manangToBesisahar,
      D.besisaharToPokhara,
      ...MARDI_UP,
      D.badalDandaToSiding,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 12,
    flights: ["to-kathmandu"],
    overview: [
      "This 19-day trip takes you to two very different high places in the Annapurna region: Tilicho Lake (4,919 m), one of the highest lakes in the world, on the Manang side of the range, and Mardi Himal Base Camp (4,500 m), on the ridge below Machhapuchhre. You drive up the Marsyangdi valley to Chame and walk through Pisang and Manang, where you rest a day to acclimatise.",
      "From Manang the trail turns west through Khangsar and across steep scree to Tilicho Base Camp, and an early climb brings you to the lake beneath the ice cliffs of Tilicho Peak. After driving back down to Pokhara, you finish on the quiet Mardi Himal ridge, where your acclimatisation from Manang makes the climb to base camp feel easy.",
    ],
    highlights: [
      ["Tilicho Lake (4,919 m)", "Stand on the shore of one of the highest lakes in the world, beneath the ice cliffs of Tilicho Peak (7,134 m)."],
      ["Manang and the upper Marsyangdi", "Walk the high trail through Ghyaru and Ngawal, past prayer walls and old stone villages beneath Annapurna II, III and Gangapurna."],
      ["Khangsar and Shree Kharka", "Leave the busy Circuit for a quieter valley of stone villages and summer pastures."],
      ["Two sides of the Annapurnas", "See the range from the dry, Tibetan-style north and from the green, forested south."],
      ["Mardi Himal Base Camp", "Finish on the quiet Mardi Himal ridge, with Machhapuchhre close overhead."],
    ],
    altitude:
      "Tilicho Lake (4,919 m) is the highest point of the trip, and the highest nights are at Shree Kharka (4,060 m) and Tilicho Base Camp (4,150 m). You climb gradually from Chame, take a rest day in Manang and only then head for the lake, coming straight back down afterwards. Tell your guide at once about headaches, nausea, loss of appetite or dizziness. By the time you reach the Mardi Himal ridge you are well acclimatised.",
    inclusions: [
      "Airport pickup and drop-off in Kathmandu.",
      "Hotel accommodation in Kathmandu and Pokhara on a twin-sharing basis with breakfast.",
      "Transport from Kathmandu to Besisahar, and a shared jeep from Besisahar to Chame.",
      "Jeep from Manang to Besisahar, and transport from Besisahar to Pokhara.",
      "Private transport from Pokhara to Kande, and from Siding back to Pokhara.",
      "Tourist bus from Pokhara to Kathmandu.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "A challenging trek. The trail to Tilicho Base Camp crosses steep, loose scree, the climb to Tilicho Lake (4,919 m) is steep and at high altitude, and several nights are spent above 4,000 m. You do not need technical skills, but you should be fit, used to long days on foot, and ideally have trekked before.",
      experience: "Previous trekking experience is strongly recommended, ideally a multi-day trek above 3,000 m. Train for two to three months beforehand with long hill walks and stair climbs carrying a daypack.",
      altitude: "Tilicho Lake at 4,919 m is the highest point, and the highest nights are at Shree Kharka (4,060 m) and Tilicho Base Camp (4,150 m). The itinerary climbs gradually and includes a rest day in Manang before the lake. Your guide checks on you every day and will turn back with you if needed.",
      insureTo: "5,000 m",
      season: "The trail to Tilicho Lake is usually open from March to May and from late September to November; snow and landslides can close it at other times.",
      changes: "Yes. We can add the crossing of Thorong La, which makes it our Mardi Himal Trek with Annapurna Circuit and Tilicho Lake, add a second acclimatisation day, or fly from Pokhara to Kathmandu. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal Trek with Tilicho Lake | 19 Days",
      description: "Tilicho Lake (4,919 m) on the Manang side of the Annapurnas and Mardi Himal Base Camp (4,500 m) on one 19-day guided trek from Kathmandu.",
      keywords: "Mardi Himal Trek with Tilicho Lake, Tilicho Lake Trek, Tilicho Lake and Mardi Himal Trek, Manang Trek, Mardi Himal Trek, Annapurna Trek",
      tags: "Mardi Himal Trek, Tilicho Lake, Manang, Annapurna Region, Challenging Trek, Tea House Trek, Guided Trek",
    },
    similar: ["mardi-himal-trek-with-annapurna-circuit-and-tilicho-lake", "mardi-himal-trek-with-annapurna-circuit"],
  },
  {
    slug: "mardi-himal-trek-with-annapurna-circuit-and-tilicho-lake",
    title: "Mardi Himal Trek with Annapurna Circuit and Tilicho Lake",
    price: 1295,
    difficulty: "challenging",
    maxAltitude: 5416,
    heroImage: "mardi-treks/vhpn3d9tt2n45esgqahx",
    days: [
      D.arriveKathmandu,
      D.kathmanduToBesisahar,
      D.besisaharToChame,
      D.chameToUpperPisang,
      D.upperPisangToManang,
      D.manangAcclimatisation,
      D.manangToShreeKharka,
      D.shreeKharkaToTilichoBaseCamp,
      D.tilichoLakeToShreeKharka,
      D.shreeKharkaToYakKharka,
      D.yakKharkaToThorongPhedi,
      D.thorongLaToMuktinath,
      D.muktinathToJomsom,
      D.jomsomToPokhara,
      ...MARDI_UP,
      D.badalDandaToSiding,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 14,
    flights: ["to-kathmandu"],
    overview: [
      "The fullest trip we run in the Annapurna region: 21 days that take in Tilicho Lake (4,919 m), the crossing of Thorong La (5,416 m) and the Mardi Himal ridge. You drive up the Marsyangdi valley to Chame, walk through Pisang and Manang, and turn west through Khangsar to Tilicho Lake, one of the highest lakes in the world.",
      "From Tilicho you cross the hillside to Yak Kharka and climb over Thorong La to Muktinath, sacred to Hindus and Buddhists, then fly from Jomsom to Pokhara. The trip ends on the quiet Mardi Himal ridge, where Machhapuchhre stands close overhead and, after three weeks at altitude, the climb to Mardi Himal Base Camp (4,500 m) feels easy.",
    ],
    highlights: [
      ["Tilicho Lake (4,919 m)", "Stand on the shore of one of the highest lakes in the world, beneath the ice cliffs of Tilicho Peak (7,134 m)."],
      ["Cross Thorong La (5,416 m)", "Climb one of the highest trekking passes in Nepal, between the Marsyangdi and Kali Gandaki valleys."],
      ["Manang and the upper Marsyangdi", "Walk through Tibetan-style villages, past prayer walls and monasteries, beneath Annapurna II, III and Gangapurna."],
      ["Muktinath and the mountain flight", "Visit the Muktinath temples, then fly between Dhaulagiri and the Annapurnas from Jomsom to Pokhara."],
      ["Mardi Himal Base Camp", "Finish on the quiet Mardi Himal ridge, with Machhapuchhre close overhead."],
    ],
    altitude:
      "Thorong La (5,416 m) is the highest point of the trip, and you sleep at Thorong Phedi (4,450 m) the night before. The route climbs gradually from Chame, with a rest day in Manang, and the nights at Shree Kharka and Tilicho Base Camp before the pass help your body adjust further. Tell your guide at once about headaches, nausea, loss of appetite or dizziness.",
    inclusions: [
      "Airport pickup and drop-off in Kathmandu.",
      "Hotel accommodation in Kathmandu and Pokhara on a twin-sharing basis with breakfast.",
      "Transport from Kathmandu to Besisahar, and a shared jeep from Besisahar to Chame.",
      "Jeep from Muktinath to Jomsom.",
      "Flight from Jomsom to Pokhara for you and your guide.",
      "Private transport from Pokhara to Kande, and from Siding back to Pokhara.",
      "Tourist bus from Pokhara to Kathmandu.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "One of our hardest trips: 21 days, with the scree trail to Tilicho Base Camp, the steep climb to Tilicho Lake and an eight-to-nine-hour day over Thorong La, all at high altitude. You do not need technical skills, but you should be fit, used to long days on foot, and have trekked before.",
      experience: "Yes, we recommend previous trekking experience, ideally a multi-day trek above 3,000 m. Train for two to three months beforehand with long hill walks and stair climbs carrying a daypack.",
      altitude: "Thorong La at 5,416 m is the highest point, and you sleep at Thorong Phedi (4,450 m) the night before. By then you have rested in Manang and spent nights above 4,000 m at Shree Kharka and Tilicho Base Camp. Your guide checks on you every day and will turn back with you if needed. If heavy snow closes the pass, we wait a day or change the plan with you.",
      insureTo: "5,500 m",
      season: "Tilicho Lake and Thorong La are usually reached from March to May and from October to November; snow and landslides can close them at other times.",
      changes: "Yes. We can leave out Tilicho Lake, which makes it our Mardi Himal Trek with Annapurna Circuit, add an acclimatisation day, or drive from Jomsom instead of flying. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal, Annapurna Circuit & Tilicho Lake Trek | 21 Days",
      description: "Tilicho Lake, Thorong La (5,416 m), Muktinath and Mardi Himal Base Camp on one 21-day guided trek in the Annapurna region.",
      keywords: "Mardi Himal Trek with Annapurna Circuit and Tilicho Lake, Annapurna Circuit with Tilicho Lake, Tilicho Lake Trek, Thorong La Pass, Mardi Himal Trek, Annapurna Circuit Trek",
      tags: "Mardi Himal Trek, Annapurna Circuit, Tilicho Lake, Thorong La, Annapurna Region, Challenging Trek, Guided Trek",
    },
    similar: ["mardi-himal-trek-with-tilicho-lake", "mardi-himal-trek-with-annapurna-circuit"],
  },
  {
    slug: "mardi-himal-trek-with-jomsom-and-muktinath",
    title: "Mardi Himal Trek with Jomsom and Muktinath",
    price: 895,
    difficulty: "moderate",
    maxAltitude: 4500,
    heroImage: "mardi-treks/jiez5xbdlhfzxt95z0em",
    days: [
      D.arriveKathmandu,
      D.driveToPokhara,
      D.pokharaToJomsomToKagbeni,
      D.kagbeniToMuktinath,
      D.muktinathToJomsomViaLubra,
      D.jomsomToPokhara,
      ...MARDI_UP,
      D.badalDandaToSiding,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 8,
    flights: ["to-pokhara", "to-kathmandu"],
    overview: [
      "This 13-day trip shows you both sides of the Annapurnas. You fly from Pokhara to Jomsom, in the dry, windswept valley of the Kali Gandaki, and walk through the old villages of Kagbeni and Jharkot to Muktinath, a temple sacred to Hindus and Buddhists, returning to Jomsom through the Bon village of Lubra.",
      "Back in Pokhara, you head for the green south side of the range and the Mardi Himal ridge, walking up through rhododendron forest to Mardi Himal Base Camp (4,500 m) beneath Machhapuchhre. The nights in Mustang, up to 3,800 m at Muktinath, help your body adjust before the climb.",
    ],
    highlights: [
      ["Two sides of the Annapurnas", "See the range from the dry Kali Gandaki valley in the north and from the forested Mardi Himal ridge in the south."],
      ["Kagbeni and Jharkot", "Walk through old villages of mud-brick houses, monasteries and fortresses at the edge of Upper Mustang."],
      ["Muktinath", "Visit the temple with its 108 water spouts and the natural flame of Jwala Mai, sacred to Hindus and Buddhists."],
      ["Mountain flights", "Fly between Dhaulagiri and the Annapurnas, from Pokhara to Jomsom and back."],
      ["Mardi Himal Base Camp", "Reach 4,500 m at the foot of Mardi Himal, with Machhapuchhre close overhead."],
    ],
    altitude:
      "The highest point is Mardi Himal Base Camp at 4,500 m, and the highest nights are at Muktinath (3,800 m) and High Camp (3,580 m). The days in Mustang give your body time to adjust before the climb up the Mardi Himal ridge. Walk at a steady pace, drink plenty of water and tell your guide straight away about headaches, nausea or dizziness.",
    inclusions: [
      ...KATHMANDU_INCLUDED,
      "Flights from Pokhara to Jomsom and from Jomsom to Pokhara for you and your guide.",
      "Private transport from Pokhara to Kande, and from Siding back to Pokhara.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "A moderate trek. The walking in Mustang is gentle but dry and windy, and the Mardi Himal section includes the long, steep day to Mardi Himal Base Camp at 4,500 m. Most days are four to six hours on foot.",
      experience: "No. Regular walkers in good health manage it well. Train for six to eight weeks beforehand with long walks, stair climbs and day hikes carrying a daypack.",
      altitude: "The highest point is Mardi Himal Base Camp at 4,500 m, and the highest night is at Muktinath (3,800 m). Mustang comes first, so your body has adjusted before the Mardi Himal ridge. Your guide watches for signs of altitude sickness and will descend with you if needed.",
      insureTo: "4,500 m",
      season: "Flights to and from Jomsom run only in the morning and depend on clear weather; if one is cancelled, we drive instead.",
      changes: "Yes. We can drive to Jomsom instead of flying, add a night in Kagbeni or Marpha, or start and finish in Pokhara. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal Trek with Jomsom and Muktinath | 13 Days",
      description: "Fly to Jomsom, walk to Muktinath through Kagbeni, then climb to Mardi Himal Base Camp (4,500 m) on a 13-day guided trek in the Annapurna region.",
      keywords: "Mardi Himal Trek with Jomsom and Muktinath, Jomsom Muktinath Trek, Muktinath and Mardi Himal Trek, Kagbeni, Mardi Himal Trek, Annapurna Trek",
      tags: "Mardi Himal Trek, Jomsom, Muktinath, Kagbeni, Annapurna Region, Tea House Trek, Guided Trek",
    },
    similar: ["mardi-himal-trek-with-annapurna-circuit", "mardi-himal-trek"],
  },
  {
    slug: "mardi-himal-trek-with-annapurna-base-camp-and-ghandruk",
    title: "Mardi Himal Trek with Annapurna Base Camp and Ghandruk",
    price: 875,
    difficulty: "moderate",
    maxAltitude: 4500,
    heroImage: "mardi-treks/home-hero/machhapuchhre-sunset-from-high-camp",
    days: [
      D.arriveKathmandu,
      D.driveToPokhara,
      ...MARDI_UP,
      ...TO_SANCTUARY,
      D.bambooToChhomrong,
      D.chhomrongToGhandruk,
      D.ghandrukToPokhara,
      D.pokharaToKathmandu,
      D.departKathmandu,
    ],
    porterDays: 13,
    flights: ["to-pokhara", "to-kathmandu"],
    overview: [
      "This 17-day trek joins the Mardi Himal ridge to the Annapurna Sanctuary and comes out through Ghandruk, one of the largest Gurung villages in Nepal. You start on the quiet Mardi Himal trail to Mardi Himal Base Camp (4,500 m), then descend to Landruk and Chhomrong and follow the Modi Khola gorge to Annapurna Base Camp (4,130 m).",
      "On the way back you spend an easier afternoon in Chhomrong, then cross to Ghandruk, with its stone houses, slate roofs and museum of Gurung life, before a short walk and drive to Pokhara. It suits trekkers who want both base camps and more time in the villages along the way.",
    ],
    highlights: [
      ["Two base camps in one trip", "Stand at Mardi Himal Base Camp (4,500 m) and sleep at Annapurna Base Camp (4,130 m), with Machhapuchhre in view from both."],
      ["The Annapurna Sanctuary", "Wake up at Annapurna Base Camp surrounded by Annapurna I, Annapurna South, Hiunchuli and Gangapurna."],
      ["Ghandruk", "Spend a night in one of Nepal's largest Gurung villages and visit its museum of Gurung life."],
      ["Landruk and Chhomrong", "Stay in Gurung villages on both sides of the Modi Khola, facing Annapurna South."],
      ["The Mardi Himal ridge", "Walk above the tree line on a grassy ridge that sees far fewer trekkers than the main routes."],
    ],
    altitude:
      "The highest point is Mardi Himal Base Camp at 4,500 m, and the highest night is at Annapurna Base Camp (4,130 m). Because you climb the Mardi Himal ridge first and come back down before heading into the Sanctuary, your body has time to adjust before the second climb. Walk at a steady pace, drink plenty of water and tell your guide straight away about headaches, nausea or dizziness.",
    inclusions: [
      ...KATHMANDU_INCLUDED,
      "Private transport from Pokhara to Kande, and from Kimche back to Pokhara.",
      ...COMMON_INCLUDED,
    ],
    exclusions: [...KATHMANDU_EXCLUDED, ...COMMON_EXCLUDED],
    faq: {
      hard: "It is a moderate trek. Most days involve five to seven hours of walking with long stone staircases, especially around Chhomrong, and the day to Mardi Himal Base Camp is steep and long. You do not need climbing skills, but you should be able to walk uphill for several hours a day, many days in a row.",
      experience: "No, but it helps. If you are new to trekking, train for two months beforehand with long walks, stair climbs and day hikes carrying a daypack.",
      altitude: "The trip goes no higher than 4,500 m, and you sleep at Annapurna Base Camp (4,130 m) only after reaching 4,500 m on the Mardi Himal ridge and coming back down. Your guide watches for signs of altitude sickness and will descend with you if needed. Tell them early about headaches, nausea, loss of appetite or dizziness.",
      insureTo: "4,500 m",
      changes: "Yes. We can add the hot springs at Jhinu Danda, a rest day, or start and finish in Pokhara. Tell us what you would like when you enquire.",
    },
    meta: {
      title: "Mardi Himal, Annapurna Base Camp & Ghandruk | 17 Days",
      description: "Mardi Himal Base Camp, Annapurna Base Camp and the Gurung village of Ghandruk on one 17-day guided trek from Kathmandu.",
      keywords: "Mardi Himal Trek with Annapurna Base Camp and Ghandruk, Mardi Himal ABC Ghandruk Trek, Annapurna Base Camp Trek, Ghandruk, Mardi Himal Trek",
      tags: "Mardi Himal Trek, Annapurna Base Camp, Ghandruk, Annapurna Region, Tea House Trek, Guided Trek",
    },
    similar: ["mardi-himal-trek-with-annapurna-base-camp", "mardi-himal-trek-with-ghandruk-village"],
  },
];

/** The facts box's Start / End, "Kathmandu to Kathmandu", read from the arrival and departure days. */
function startEnd(c: Combo): string {
  const town = (title: string) => title.replace(/^(Arrival in|Departure from) /, "").replace(/ \(.*$/, "");
  return `${town(c.days[0].title)} to ${town(c.days.at(-1)!.title)}`;
}

const ul = (items: string[]) => `<ul>${items.map((item) => `<li><p>${item}</p></li>`).join("")}</ul>`;

function faqs(c: Combo): { question: string; answer: string }[] {
  const name = c.title;
  return [
    { question: `How difficult is the ${name}?`, answer: c.faq.hard },
    { question: `Do I need previous trekking experience for the ${name}?`, answer: c.faq.experience },
    {
      question: `What permits do I need for the ${name}?`,
      answer: "You need the Annapurna Conservation Area Permit (ACAP) and a TIMS card. We arrange both before the trek, and the fees are included in the price. Bring your passport and two passport photos, or send us copies in advance.",
    },
    { question: "How do you deal with altitude on this trek?", answer: c.faq.altitude },
    {
      question: "Is travel insurance required?",
      answer: `Yes. Your policy must cover trekking up to ${c.faq.insureTo} and emergency helicopter evacuation. We ask for your policy details before the trek starts.`,
    },
    {
      question: `When is the best time for the ${name}?`,
      answer:
        "Spring (March to May) and autumn (September to November) bring the most settled weather and the clearest views, and in spring the rhododendron forests flower. Winter is possible with warm gear, but snow can close the higher sections. The monsoon (June to August) brings rain, leeches and cloud." +
        (c.faq.season ? ` ${c.faq.season}` : ""),
    },
    {
      question: "Where do we sleep and eat on the trek?",
      answer: "In teahouses: family-run lodges with twin rooms, shared bathrooms and a warm dining room. Menus include dal bhat, noodles, soups, pasta and eggs. Food and rooms get simpler and more expensive the higher you go, and the highest lodges can be full in peak season.",
    },
    {
      question: "Can I charge my phone and use Wi-Fi?",
      answer: "Most teahouses can charge devices and many have Wi-Fi, usually for a small fee, and both become less reliable higher up. Mobile signal is patchy on the ridges and in the gorges. Bring a power bank and spare batteries, which drain faster in the cold.",
    },
    {
      question: "Do I need a porter?",
      answer: "A porter is optional. One porter carries the bags of two trekkers, up to about 20 kg in all, so you carry only a daypack. You can add a porter when you book; the price is listed under Add-ons.",
    },
    { question: `Can the ${name} itinerary be changed?`, answer: c.faq.changes },
  ];
}

function addons(c: Combo) {
  const list = [
    {
      title: "Porter",
      description: "One porter carries the bags of two trekkers, so you walk with a light daypack.",
      unit: "porter",
      pricePerUnit: c.porterDays * PORTER_PER_DAY,
    },
  ];
  if (c.flights.includes("to-pokhara")) {
    list.push({ title: "Flight from Kathmandu to Pokhara", description: "Replace the bus with a 25-minute flight, with airport transfers at both ends.", unit: "person", pricePerUnit: FLIGHT_PRICE });
  }
  if (c.flights.includes("to-kathmandu")) {
    list.push({ title: "Flight from Pokhara to Kathmandu", description: "Replace the bus with a 25-minute flight, with airport transfers at both ends.", unit: "person", pricePerUnit: FLIGHT_PRICE });
  }
  return list;
}

function sections(c: Combo) {
  const highlightsId = `custom-${c.slug}-highlights`;
  const altitudeId = `custom-${c.slug}-altitude`;
  const customSections = [
    {
      id: highlightsId,
      type: "custom",
      visible: true,
      label: "Custom Section",
      data: { heading: "Trip Highlights", content: ul(c.highlights.map(([title, text]) => `<strong>${title}: </strong>${text}`)) },
    },
    {
      id: altitudeId,
      type: "custom",
      visible: true,
      label: "Custom Section",
      data: { heading: "Altitude & Acclimatization", content: p(c.altitude) },
    },
  ];
  const sectionOrder = [
    "details", "seo", "overview", highlightsId, "itinerary", "inEx", "map", "pricing", "addons",
    altitudeId, "faqs", "gallery", "fixedDepartures", "similarTreks",
  ];
  const sectionData = {
    itinerary: { heading: "Itinerary", description: `Day by day, the ${c.days.length}-day ${c.title}.` },
    inEx: { heading: "Inclusions & Exclusions", description: "What the price covers, and what to budget for yourself." },
    pricing: { heading: "Pricing", description: "The price per person falls as your group grows." },
    addons: { heading: "Add-ons", description: "Optional extras you can add when you book." },
    faqs: { heading: "Frequently Asked Questions", description: "Difficulty, permits, insurance and life on the trail." },
    gallery: { heading: "Gallery", description: "Photos from the trail." },
    map: { heading: "Route Map", description: `The route of the ${c.title}.` },
    fixedDepartures: { heading: "Fixed Departures", description: "Join a set departure, or ask us for your own dates." },
  };
  return { customSections, sectionOrder, sectionData };
}

function validate(c: Combo, errors: string[]) {
  const at = `[${c.slug}]`;
  if (!/^[a-z0-9-]+$/.test(c.slug)) errors.push(`${at} bad slug`);
  if (c.highlights.length !== 5) errors.push(`${at} expected 5 highlights`);
  if (faqs(c).length !== 10) errors.push(`${at} expected 10 FAQs`);
  if (!/^Arrival in /.test(c.days[0].title)) errors.push(`${at} day 1 is not an arrival`);
  if (!/^Departure from /.test(c.days.at(-1)!.title)) errors.push(`${at} last day is not a departure`);
  if (c.meta.title.length > 60) errors.push(`${at} meta title is ${c.meta.title.length} characters`);
  if (c.meta.description.length > 160) errors.push(`${at} meta description is ${c.meta.description.length} characters`);
  const highest = Math.max(...c.days.flatMap((d) => [...d.title.matchAll(/\(([\d,]+) m\)/g)].map((m) => Number(m[1].replace(",", "")))));
  if (highest !== c.maxAltitude) errors.push(`${at} maxAltitude ${c.maxAltitude} but the itinerary reaches ${highest}`);
  for (const [i, d] of c.days.entries()) {
    if (!/^[\d,]+ m$/.test(d.elevation)) errors.push(`${at} day ${i + 1} elevation "${d.elevation}"`);
  }
}

async function main() {
  const errors: string[] = [];
  for (const c of COMBOS) validate(c, errors);
  if (new Set(COMBOS.map((c) => c.slug)).size !== COMBOS.length) errors.push("duplicate slugs");
  if (errors.length) throw new Error("Definition errors:\n  " + errors.join("\n  "));

  const category = await prisma.category.findUnique({ where: { slug: CATEGORY_SLUG }, select: { id: true } });
  if (!category) throw new Error(`no "${CATEGORY_SLUG}" category`);
  const existing = new Map(
    (await prisma.trek.findMany({ select: { id: true, slug: true, status: true } })).map((t) => [t.slug, t]),
  );
  const missingSimilar = [...new Set(COMBOS.flatMap((c) => c.similar))].filter(
    (slug) => !existing.has(slug) && !COMBOS.some((c) => c.slug === slug),
  );
  if (missingSimilar.length) throw new Error(`similar treks not found: ${missingSimilar.join(", ")}`);

  console.log(APPLY ? (PUBLISH ? "APPLYING AND PUBLISHING" : "APPLYING (as drafts)") : "DRY RUN (pass --apply to write)");
  for (const c of COMBOS) {
    const state = existing.get(c.slug);
    const solo = c.price + TIER_STEPS[0][1];
    console.log(
      `${state ? `EXISTS (${state.status})` : "CREATE"}  ${c.slug}\n` +
        `        ${c.title} · ${c.days.length} days · ${c.difficulty} · max ${c.maxAltitude.toLocaleString("en-US")} m · ` +
        `$${c.price}–$${solo} · porter $${c.porterDays * PORTER_PER_DAY}`,
    );
  }
  if (!APPLY) return;

  const created: Combo[] = [];
  for (const c of COMBOS) {
    if (existing.has(c.slug)) continue;
    const { customSections, sectionOrder, sectionData } = sections(c);
    const row = await prisma.trek.create({
      data: {
        title: c.title,
        slug: c.slug,
        subtitle: startEnd(c),
        categoryId: category.id,
        price: c.price,
        duration: c.days.length,
        difficulty: c.difficulty,
        maxGroupSize: 12,
        maxAltitude: c.maxAltitude,
        bestTime: "Mar-May, Sep-Nov",
        heroImage: c.heroImage,
        overview: c.overview.map(p).join(""),
        inclusions: ul(c.inclusions),
        exclusions: ul(c.exclusions),
        customSections: JSON.stringify(customSections),
        sectionOrder: JSON.stringify(sectionOrder),
        sectionData: JSON.stringify(sectionData),
        addons: JSON.stringify(addons(c)),
        fixedDepartureDays: JSON.stringify([]),
        customStartDates: JSON.stringify([]),
        metaTitle: c.meta.title,
        metaDescription: c.meta.description,
        keywords: c.meta.keywords,
        tags: c.meta.tags,
        status: "draft",
        itinerary: {
          create: c.days.map((d, i) => ({
            dayNumber: i + 1,
            title: d.title,
            description: p(d.text),
            elevation: d.elevation,
            accommodation: d.stay,
            placeDescription: d.place,
          })),
        },
        pricingTiers: { create: TIER_STEPS.map(([groupSize, step]) => ({ groupSize, pricePerPerson: c.price + step })) },
        faqs: { create: faqs(c) },
      },
      select: { id: true, slug: true, status: true },
    });
    existing.set(c.slug, row);
    created.push(c);
    console.log(`  created ${c.slug} (draft)`);
  }
  if (!created.length) {
    console.log("\nNothing new to create.");
    return;
  }

  // Similar treks, now that every slug has an id: only on the trips just created.
  for (const c of created) {
    const ids = c.similar.map((slug) => existing.get(slug)!.id);
    await prisma.trek.update({ where: { slug: c.slug }, data: { similarTrekIds: JSON.stringify(ids) } });
  }

  if (!PUBLISH) {
    console.log("\nCreated as drafts. Publish them in the admin, or create new ones with --apply --publish.");
    return;
  }

  const now = new Date();
  for (const c of created) {
    await prisma.trek.update({ where: { slug: c.slug }, data: { status: "published", publishedAt: now } });
    console.log(`  published ${c.slug}`);
  }

  // The Treks menu is chosen by hand in the admin, so new trips are not added to it here.
  console.log("\nDone. Next: npm run cache:refresh -- --revalidate-url https://marditreks.com");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
