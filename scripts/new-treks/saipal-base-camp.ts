import { KATHMANDU, KTM_RETURN_PLACE, p, type NewTrek, type TrekPhoto } from "./types";

/**
 * Chainpur, in Bajhang, up the Saipal valley to the south base camp of Saipal
 * (7,031 m), the highest mountain in Bajhang. A Kathmandu-to-Kathmandu trip in
 * the current catalogue shape (no arrival or departure day), created by
 * scripts/create-city-treks.mts rather than create-new-treks.mts.
 *
 * Route: the southern approach the Saipal Rural Municipality now promotes —
 * road from Dhangadhi to Chainpur, then on foot through Talkot, Sunpani and
 * Dhalaun, over the pass above Dhalaun to Kakarkot, the last village, and up
 * the Ghatganga Khola past Khahare and Dotale to the base camp. Sources: The
 * Kathmandu Post (24 July 2026: road to Dhalaun, "accommodation is available
 * only as far as Dotale, around half a day below Saipal Base Camp"), Kantipur
 * (March 2026: the Jadalek–Dhalaun jeep road is not yet joined to Chainpur's),
 * and the operator itinerary at raaikatours.com/mt-saipal-trek (Talkot, Kuwa,
 * Dhalaun, Kakarkot, Khahare, Dodhale, base camp at 4,500 m).
 *
 * Positions are OpenStreetMap nodes (Chainpur, Talkot rural municipality
 * office, Sunpani Bazar, Dhalaun, Kangarkot = Kakarkot, the 2,970 m pass) and
 * heights are SRTM readings at them, rounded. Khahare, Dotale and the base
 * camp have no OSM node: they are placed on the Ghatganga Khola at the walking
 * times the sources give, and their heights read off SRTM there. The camp is on
 * the flat valley head below Saipal's south-east glaciers (SRTM 4,120 m); the
 * moraine within 1.5 km of it reaches 4,500 m, the height the operator gives.
 */
const DHANGADHI = { lng: 80.5833, lat: 28.7 };
const DHANGADHI_PLACE = "A city on the far-western Terai and the air gateway to Bajhang and the Saipal valley.";
const CHAINPUR = { lng: 81.1963, lat: 29.5509 };
const CHAINPUR_PLACE = "The district headquarters of Bajhang, on the Seti river, and the last town before the Saipal valley.";
const SUNPANI = { lng: 81.3228, lat: 29.6493 };
const SUNPANI_PLACE = "A small ridge-top bazaar on the trail between Talkot and the Saipal valley.";
const DHALAUN = { lng: 81.3672, lat: 29.697 };
const DHALAUN_PLACE = "The largest village in Saipal Rural Municipality, below the pass into the Ghatganga valley.";
// Approximate: no OpenStreetMap node; placed on the Ghatganga Khola about three hours above Kakarkot.
const KHAHARE = { lng: 81.399, lat: 29.7602 };
const KHAHARE_PLACE = "A forest camp beside the Ghatganga Khola, above Kakarkot, the last village on the route.";
// Approximate: placed on the Ghatganga Khola half a day below the base camp.
const DOTALE = { lng: 81.46, lat: 29.781 };
const DOTALE_PLACE = "The highest place on the route with any accommodation, half a day below Saipal Base Camp.";
// Approximate: the flat valley head below Saipal's south-east glaciers.
const BASE_CAMP = { lng: 81.515, lat: 29.858 };
const BASE_CAMP_PLACE = "The base camp at the head of the Ghatganga valley, below the south side of Saipal (7,031 m).";

/**
 * Hero (first) and gallery photos. Public domain only — US government works
 * (USAID, October 2017, Bajhang; NASA, ISS Expedition 64) from Wikimedia
 * Commons — so captions carry no credit; provenance is recorded in
 * scripts/gallery-content/PHOTO-CREDITS.md. `file` names the Cloudinary image
 * (scripts/images/upload.mts builds the public id from it); `url` is the
 * Commons original.
 */
const COMMONS = "https://upload.wikimedia.org/wikipedia/commons";
const USAID = "USAID_Measuring_Impact_Conservation_Enterprise_Retrospective_%28Nepal%3B_Asian_Network_for_Sustainable_Agriculture_and_Bioresrouces%29";
export const saipalBaseCampPhotos: TrekPhoto[] = [
  {
    file: "terraced-hillsides-above-chainpur-bajhang.jpg",
    url: `${COMMONS}/f/f5/${USAID}_%2839396886595%29.jpg`,
    commons: "File:USAID Measuring Impact Conservation Enterprise Retrospective (Nepal; Asian Network for Sustainable Agriculture and Bioresrouces) (39396886595).jpg",
    artist: "Jason Houston for USAID",
    alt: "Terraced fields on a hillside above Chainpur in Bajhang, far-western Nepal, with sunlight breaking through the clouds.",
    caption: "Terraced hillsides above Chainpur.",
  },
  {
    file: "saipal-north-side-from-the-international-space-station.jpg",
    url: `${COMMONS}/b/bb/ISS064-E-12595_-_View_of_Nepal_-_Saipal_%28North_side%29_-_Gurans_Himal_-_Kairang_Khola_%28cropped%29.jpg`,
    commons: "File:ISS064-E-12595 - View of Nepal - Saipal (North side) - Gurans Himal - Kairang Khola (cropped).jpg",
    artist: "NASA (ISS Expedition 64 crew)",
    alt: "Saipal and the snow-covered ridges of the Gurans Himal photographed from the International Space Station.",
    caption: "Saipal and the Gurans Himal from space.",
  },
  {
    file: "terraced-farmland-in-the-valley-outside-chainpur.jpg",
    url: `${COMMONS}/7/79/${USAID}_%2826421674608%29.jpg`,
    commons: "File:USAID Measuring Impact Conservation Enterprise Retrospective (Nepal; Asian Network for Sustainable Agriculture and Bioresrouces) (26421674608).jpg",
    artist: "Jason Houston for USAID",
    alt: "Terraced farmland on the valley floor outside Chainpur, Bajhang, with forested hills behind.",
    caption: "Farmland outside Chainpur.",
  },
  {
    file: "seti-river-at-chainpur-bajhang.jpg",
    url: `${COMMONS}/5/5c/${USAID}_%2840248952212%29.jpg`,
    commons: "File:USAID Measuring Impact Conservation Enterprise Retrospective (Nepal; Asian Network for Sustainable Agriculture and Bioresrouces) (40248952212).jpg",
    artist: "Jason Houston for USAID",
    alt: "The Seti river flowing over boulders through the hills just outside Chainpur in Bajhang.",
    caption: "The Seti river at Chainpur.",
  },
  {
    file: "hill-ridges-and-snow-peak-near-chainpur.jpg",
    url: `${COMMONS}/7/77/${USAID}_%2839582544424%29.jpg`,
    commons: "File:USAID Measuring Impact Conservation Enterprise Retrospective (Nepal; Asian Network for Sustainable Agriculture and Bioresrouces) (39582544424).jpg",
    artist: "Jason Houston for USAID",
    alt: "Steep, eroded hill ridges near Chainpur with a snow peak on the horizon, Bajhang.",
    caption: "The hills around Chainpur.",
  },
  {
    file: "lokta-paper-drying-in-a-bajhang-village.jpg",
    url: `${COMMONS}/9/92/${USAID}_%2825422971217%29.jpg`,
    commons: "File:USAID Measuring Impact Conservation Enterprise Retrospective (Nepal; Asian Network for Sustainable Agriculture and Bioresrouces) (25422971217).jpg",
    artist: "Jason Houston for USAID",
    alt: "Sheets of handmade lokta paper drying in wooden frames on a hillside in a Bajhang village.",
    caption: "Lokta paper drying in a Bajhang village.",
  },
  {
    file: "fields-and-farmhouse-near-chainpur.jpg",
    url: `${COMMONS}/3/31/${USAID}_%2840248955822%29.jpg`,
    commons: "File:USAID Measuring Impact Conservation Enterprise Retrospective (Nepal; Asian Network for Sustainable Agriculture and Bioresrouces) (40248955822).jpg",
    artist: "Jason Houston for USAID",
    alt: "Ploughed terraces and a stone farmhouse in the hills near Chainpur, Bajhang.",
    caption: "Farmland near Chainpur.",
  },
];

export const saipalBaseCampTrek: NewTrek = {
  region: "Far West Nepal",
  price: 2225,
  difficulty: "challenging",
  maxAltitude: 4500,
  center: [81.36, 29.71],
  zoom: 9.6,
  content: {
    slug: "saipal-base-camp-trek",
    title: "Saipal Base Camp Trek",
    overview:
      "<p>The <strong>Saipal Base Camp Trek</strong> climbs to the foot of <strong>Saipal (7,031 m)</strong>, the highest mountain in Bajhang and the second-highest in far-western Nepal after Api. The walk starts at <strong>Chainpur</strong>, the old seat of the rajas of Bajhang on the Seti river, and climbs through the terraced villages of Talkot, Sunpani and <strong>Dhalaun</strong>, then over a 2,970 m pass to Kakarkot, the last village, and up the forested <strong>Ghatganga valley</strong> to a base camp at 4,100 m below the mountain's glaciers.</p><p>Until a few years ago almost nobody came here; the rural municipality counted a hundred or so visitors a year. A road is now pushing towards Dhalaun and the valley is opening up, but it is still a long way from anywhere: homestays and simple lodges run only as far as Dotale, half a day below the base camp, and the last nights are camped with a cook crew. In return you get a 7,000 m peak with its glaciers and moraines almost to yourself, and a walk through hill villages that very few foreigners have seen.</p>",
    highlights: [
      ["Saipal (7,031 m)", "Stand below the highest mountain in Bajhang and the second-highest in far-western Nepal, first climbed by a Japanese expedition in 1963."],
      ["Two Nights at Saipal Base Camp", "Camp at 4,100 m at the head of the Ghatganga valley, with a morning on the moraine at around 4,500 m."],
      ["The Villages of Bajhang", "Walk through terraced farming villages where homestays are the only lodging and outsiders are still a rarity."],
      ["Chainpur and the Seti Valley", "Start from the old seat of the rajas of Bajhang, on the Seti river in the hills of the far west."],
      ["A Valley Just Opening Up", "Trek a route with no lodges above Dotale, before the new road and the visitors it brings change it."],
    ],
    sections: [
      {
        heading: "Best Time to Trek",
        content:
          "<p><strong>April to early June</strong> and <strong>late September to November</strong> are the seasons. Autumn is the clearer of the two, with settled weather and the sharpest views of Saipal from the moraine; spring brings rhododendron in the forest of the Ghatganga valley and longer, warmer days, though cloud tends to build over the mountain by midday.</p><p>Snow lies on the upper valley from December to March and the camp at the base of the mountain is not practical then. The monsoon, from late June to mid-September, brings landslides on the long road from Dhangadhi and on the trail itself, swollen streams where the bridges are only logs, and leeches in the forest, so we do not run the trek in those months.</p>",
      },
      {
        heading: "Trek Difficulty & What to Expect",
        content:
          "<p>This is a challenging trek, more for its remoteness and the state of the trail than for its height. The base camp is at 4,100 m and the highest point, on the moraine above it, is around 4,500 m, which is moderate by Himalayan standards; the biggest single gain is the 800 m from Dotale to the base camp. Walking days are five to seven hours on steep, rough paths, with one long descent of more than 1,500 m on the way out.</p><p>The trail is not maintained the way the Annapurna and Everest trails are. Flood and landslide damage goes unrepaired for seasons at a time, some streams are crossed on log bridges, and there is no mobile signal for much of the valley. You need to be fit for ten consecutive days on foot and comfortable with basic homestays and tents. The long drives at each end, a full day each way between Dhangadhi and Chainpur, are part of the effort too.</p>",
      },
      {
        heading: "Travel Insurance",
        content:
          "<p>Travel insurance covering <strong>trekking to at least 5,000 m</strong> is required, comfortably above the 4,500 m reached on the moraine at the base camp. Many standard policies stop at 3,000 m or 4,000 m, which would leave the top of the trek uninsured, so check the altitude clause before you buy.</p><p>The policy must include <strong>emergency helicopter evacuation and repatriation</strong>. The Saipal valley is among the most isolated places we trek: the nearest hospital is the district hospital at Chainpur, two days' walk and a drive from the upper valley, and serious cases go on to Dhangadhi or Kathmandu. Helicopter operators fly against a guarantee of payment from the insurer, so confirm your policy will give one. Send us your policy number and the insurer's 24-hour emergency line before departure.</p>",
      },
      {
        heading: "Packing List",
        content:
          "<p>The upper valley is camped and there is nothing to buy above Chainpur, so pack for that. Bring waterproof trekking boots, gaiters, a <strong>four-season sleeping bag rated to -15°C</strong> and an insulated mat, an insulated down jacket, a windproof and waterproof shell jacket and trousers, three or four base layers, a fleece, a warm hat, a sun hat, gloves and wool socks.</p><p>Also pack a 35-litre daypack, trekking poles for the long descents, a headlamp with spare batteries, factor 50 sunscreen and lip balm, sunglasses, a reusable bottle with purification, a personal first aid kit with blister care and any medicines discussed with your doctor, leech socks for the forest, wet wipes and hand sanitiser, a quick-dry towel, and a large power bank or small solar panel — charging is unreliable in the villages and absent at the camps.</p>",
      },
      {
        heading: "Homestays, Camping, Food & Drinking Water",
        content:
          "<p>The nights in Dhangadhi and Chainpur are in simple hotels. On the trail, the villages up to Dotale have <strong>homestays and simple lodges</strong> — a room in a family house, a shared toilet and a meal in the kitchen — and the group uses them where they are available. Above Dotale there is no accommodation at all, so the crew carries <strong>two-person tents</strong>, a mess tent and a toilet tent, and the base camp nights are camped. They are cold: expect frost at 4,100 m in any season.</p><p>A cook travels with the group and cooks three hot meals a day from supplies bought in Dhangadhi and Chainpur, with dal bhat, noodles, potatoes and soup the mainstays, and eggs and vegetables from the villages when they have some to sell. Drinking water comes from springs and streams and is boiled or treated by the crew; bring a purifier for refills on the trail.</p>",
      },
    ],
    faqs: [
      { question: "How do we get to Bajhang and how long does it take?", answer: "A flight of a little over an hour from Kathmandu to Dhangadhi in the far-western Terai, then a full day's drive north through Dadeldhura to Chainpur, the district headquarters of Bajhang. Allow ten to eleven hours on the road each way. From Chainpur a jeep takes the group to Talkot, where the walking starts." },
      { question: "Do I need a special permit?", answer: "Yes. The Saipal area of Bajhang is a restricted area for foreign visitors, so the trek needs a restricted area permit, which is issued only through a registered trekking agency and only with a licensed guide. We arrange it in Kathmandu before the trip and its cost is included in the price." },
      { question: "How high is the base camp and is altitude a concern?", answer: "The camp is at 4,100 m and the walk on the exploration day reaches around 4,500 m on the moraine. The trek gains height gradually through the villages, and the only big step is the 800 m from Dotale to the base camp, followed by a full day there before any descent. Your guide checks the group every evening and turns back anyone showing signs of altitude sickness." },
      { question: "Can we see Saipal from the base camp?", answer: "Yes. The camp sits at the head of the Ghatganga valley below the mountain's south side, with Saipal (7,031 m) and its glaciers filling the head of the valley. Mornings are usually clearest, and the walk onto the moraine on the exploration day opens up the wider view of the glaciers and the ridges either side." },
      { question: "Where do we sleep on the trek?", answer: "In simple hotels in Dhangadhi and Chainpur, in homestays and simple lodges in the villages from Sunpani to Dotale, and in tents at Khahare and the base camp, where there is no accommodation. The crew carries all the camping equipment, so the plan does not depend on finding a room." },
      { question: "Is there any mobile signal?", answer: "There is coverage in Dhangadhi and Chainpur and in some of the lower villages, but much of the Saipal valley has none. Expect to be out of contact for several days in the middle of the trek and let your family know before you leave Chainpur." },
      { question: "What is the trail like?", answer: "Steep and, in places, rough. Damage from floods and landslides is often left unrepaired for a season or more, and some streams are crossed on log bridges, so the crew may need to re-route around a broken section. Your guide checks the latest conditions with the municipality and with people coming down the valley before each stage." },
      { question: "How many staff travel with the group?", answer: "A licensed guide, an assistant guide on larger groups, a cook and kitchen crew, and porters for the tents, food and group equipment. Porters for your personal bags can be added when you book; one porter is usually shared between two trekkers." },
      { question: "What is the culture like in Bajhang?", answer: "Bajhang was a small kingdom of its own until the 1950s, with its rajas seated at Chainpur, and its hill villages keep the customs of the far west: Hindu temples to local deities, deuda songs and dances at festivals, and a dialect of Nepali quite different from Kathmandu's. Your guide will translate and explain what you see along the way." },
      { question: "Where can I withdraw cash?", answer: "In Dhangadhi, where there are plenty of ATMs, and less reliably in Chainpur. Take everything you will need for the trek before leaving Chainpur, in small notes, for drinks and snacks in the villages and for tips at the end." },
    ],
    inclusions: {
      airportTransfer: false,
      flights: ["Kathmandu to Dhangadhi return domestic flights as per the itinerary, including transfers between your hotel and the domestic terminal in Kathmandu."],
      transport: ["Private jeep transportation between Dhangadhi, Chainpur and Talkot as per the itinerary."],
      cityAccommodation: ["Accommodation in Dhangadhi and Chainpur with breakfast."],
      permits: "Restricted area permit for the Saipal area of Bajhang and the required trekking permits.",
      extra: [
        "Two-person tents, mess tent, toilet tent, and all group camping equipment.",
        "Cook and kitchen crew for the camping section of the trek.",
      ],
    },
    exclusions: {
      cityMeals: "Lunch and dinner in Dhangadhi and Chainpur.",
      unforeseen:
        "Additional accommodation, transport, or rescheduled flights caused by road blockages, trail damage, weather delays, or any other unforeseen circumstance beyond the itinerary.",
      domestic: true,
    },
    porterDays: 10,
    fixedDepartureDay: "sunday",
    itineraryDescription:
      "A 14-day trek from Chainpur in Bajhang through the villages of the Saipal valley to the base camp of Saipal (7,031 m), the highest mountain in Bajhang, in far-western Nepal.",
    inExDescription:
      "Domestic flights, transfers to the domestic terminal, jeep transport, hotel nights in Dhangadhi and Chainpur, homestays and full camping equipment with a cook crew, all trekking meals, the restricted area permit, a licensed guide, trekking map, first aid, and government taxes are included, while international flights, visa, insurance, personal gear, porter service, city meals, Kathmandu hotel nights, airport transfers, personal expenses, and tips are excluded.",
    bestTime: "Apr-Jun, Sep-Nov",
    meta: {
      title: "Saipal Base Camp Trek – 14 Days: Itinerary & Cost",
      description:
        "A 14-day trek from Chainpur in Bajhang to the base camp of Saipal (7,031 m), the highest mountain in Bajhang, through the villages of far-western Nepal.",
      keywords:
        "Saipal Base Camp Trek, Saipal Himal, Saipal trek, Bajhang trekking, Chainpur, far west Nepal trek, camping trek Nepal, remote trekking Nepal",
      tags: "Saipal Base Camp Trek, Far West, Bajhang, Camping Trek, Base Camp Trek, Nepal Trekking",
    },
  },
  days: [
    {
      title: "Fly from Kathmandu (1,400 m) to Dhangadhi (109 m)",
      elevation: "109 m",
      accommodation: "Dhangadhi",
      placeDescription: DHANGADHI_PLACE,
      ...DHANGADHI,
      html: p(
        "The trek begins with a flight of a little over an hour west across the whole country, with the Himalaya along the right-hand windows on a clear day — Ganesh, Manaslu, Annapurna and Dhaulagiri, then the ranges of the far west.",
        "<strong>Dhangadhi (109 m)</strong> is the main city of the far-western Terai, flat, hot and close to the Indian border. Your guide meets the group at the airport and takes you to the hotel.",
        "The afternoon goes on preparation: the crew buys the fresh food, fuel and supplies for the trek, since there is little to buy beyond Chainpur, and your guide confirms the jeep and the state of the road north.",
        "An evening walk through the bazaar is worth the time, and an early night is wise before a long day on the road. Overnight in Dhangadhi.",
      ),
    },
    {
      title: "Drive from Dhangadhi (109 m) to Chainpur (1,270 m)",
      elevation: "1,270 m",
      accommodation: "Chainpur",
      placeDescription: CHAINPUR_PLACE,
      ...CHAINPUR,
      html: p(
        "A long day on the road, ten to eleven hours, from the plains into the heart of the far-western hills.",
        "The road leaves the Terai at the foot of the hills and climbs through sal and pine forest to <strong>Dadeldhura</strong>, a hill town on a ridge with views north to the snow peaks on a clear morning. From there it winds on through the middle hills, dropping into river valleys and climbing out again, before following the <strong>Seti river</strong> up into Bajhang.",
        "<strong>Chainpur (1,270 m)</strong> is the district headquarters of Bajhang and was for centuries the seat of its rajas, who ruled a small kingdom of their own until the 1950s. It is a busy bazaar town on the banks of the Seti, with government offices, shops and the district hospital.",
        "It is also the last place on the route with dependable shops, banking and mobile signal. The crew finalises the loads tonight. Overnight in Chainpur.",
      ),
    },
    {
      title: "Drive to Talkot (1,750 m) and Trek to Sunpani (2,080 m)",
      elevation: "2,080 m",
      accommodation: "Sunpani",
      placeDescription: SUNPANI_PLACE,
      ...SUNPANI,
      html: p(
        "The first walking day, after a short drive out of Chainpur.",
        "A jeep takes the group east from Chainpur on a rough hill road to <strong>Talkot (1,750 m)</strong>, the centre of the rural municipality of the same name, about two hours away. The porters load up here and the walk begins.",
        "The trail climbs north through terraced fields of rice, wheat and millet, past stone houses with slate roofs and small temples to local deities. This is ordinary working farmland, and the people on the path are carrying loads to market, walking to school or herding goats — not other trekkers.",
        "<strong>Sunpani (2,080 m)</strong> is a small bazaar strung along the ridge, with a few shops and tea stalls and homestays for the night. Around 4 hours of walking after the drive. Overnight in a homestay or camp at Sunpani.",
      ),
    },
    {
      title: "Trek from Sunpani (2,080 m) to Dhalaun (2,350 m)",
      elevation: "2,350 m",
      accommodation: "Dhalaun",
      placeDescription: DHALAUN_PLACE,
      ...DHALAUN,
      html: p(
        "A full day across the hills into the Saipal Rural Municipality.",
        "The trail follows the ridge north and then contours across the heads of side valleys, dropping to streams and climbing out the other side. The forest grows thicker as the day goes on, with pine and oak on the slopes between the villages, and the terraces become narrower and steeper.",
        "<strong>Dhalaun (2,350 m)</strong> is the largest village in the municipality, a close-packed settlement of stone houses on a hillside, with the ward office, a school and fields spread across the slope below. A jeep road is being built towards it, but for now the village is reached on foot.",
        "Your guide's introductions open doors here, and the evening is a good time to sit in a kitchen and learn about life at the end of the road. Around 5–6 hours. Overnight in a homestay or camp at Dhalaun.",
      ),
    },
    {
      title: "Trek from Dhalaun (2,350 m) over the Dhalaun Pass (2,970 m) to Khahare (2,550 m)",
      elevation: "2,550 m",
      accommodation: "Khahare",
      placeDescription: KHAHARE_PLACE,
      ...KHAHARE,
      html: p(
        "The day the trek enters the Saipal valley proper.",
        "The morning starts with a steep climb of more than 600 m straight up the hill behind Dhalaun to the <strong>Dhalaun Pass (2,970 m)</strong>, a forested saddle with prayer flags and the first views north up the valley that leads to Saipal.",
        "On the far side the trail drops to <strong>Kakarkot (2,190 m)</strong>, the last village on the route — a handful of houses and fields above the <strong>Ghatganga Khola</strong>, the river that drains Saipal's southern glaciers. Lunch is here, and it is the last time the group will be among houses until the way back.",
        "The afternoon follows the Ghatganga upstream through forest to <strong>Khahare (2,550 m)</strong>, a clearing beside the river where the crew pitches the first camp of the trek. Around 6 hours. Overnight camping at Khahare.",
      ),
    },
    {
      title: "Trek from Khahare (2,550 m) to Dotale (3,300 m)",
      elevation: "3,300 m",
      accommodation: "Dotale",
      placeDescription: DOTALE_PLACE,
      ...DOTALE,
      html: p(
        "A steady climb up the valley, gaining height through the forest belt.",
        "The trail stays close to the Ghatganga Khola, crossing side streams — some on log bridges — and climbing through mixed forest of pine, oak and rhododendron. Higher up, birch and fir take over, and the river becomes a fast, milky torrent fed by the glaciers above.",
        "This part of the valley is used by herders in summer, and their stone shelters and grazing grounds open small clearings in the forest. Blue sheep and Himalayan tahr live on the cliffs above, and the forest is home to monal and other pheasants.",
        "<strong>Dotale (3,300 m)</strong> is the highest place in the valley with any accommodation, half a day below the base camp. The group stays in the simple lodge if there is room, or camps alongside. Around 4–5 hours. Overnight at Dotale.",
      ),
    },
    {
      title: "Trek from Dotale (3,300 m) to Saipal Base Camp (4,100 m)",
      elevation: "4,100 m",
      accommodation: "Saipal Base Camp",
      placeDescription: BASE_CAMP_PLACE,
      ...BASE_CAMP,
      html: p(
        "The day the trek arrives, climbing 800 m out of the forest to the foot of the mountain.",
        "The trees thin and give out above Dotale, and the valley opens into pasture, boulder fields and then moraine, with the glaciers of Saipal coming into view at its head. The gradient is steady rather than steep, and the group walks slowly to let the body adjust to the height.",
        "<strong>Saipal Base Camp (4,100 m)</strong> is on flat ground at the head of the Ghatganga valley, ringed by moraine and glaciers, with <strong>Saipal (7,031 m)</strong> rising above them — the highest mountain in Bajhang and the second-highest in the far west after Api.",
        "There are no buildings, no other expeditions as a rule, and no signal, just the crew's tents and the sound of the glacier streams. The evening is cold. Around 5–6 hours. Overnight camping at Saipal Base Camp.",
      ),
    },
    {
      title: "Exploration Day at Saipal Base Camp (4,100 m)",
      elevation: "4,100 m",
      accommodation: "Saipal Base Camp",
      placeDescription: BASE_CAMP_PLACE,
      ...BASE_CAMP,
      html: p(
        "A full day at the base camp, which is what the whole approach has been for.",
        "After breakfast the group climbs onto the moraine above the camp to around <strong>4,500 m</strong>, the highest point of the trek. From up there the view takes in Saipal's south face and the glaciers that pour off it, the ice-cut ridges either side of the valley, and the long view south down the Ghatganga to the hills you walked through.",
        "Blue sheep graze the slopes around the camp, and lammergeier and Himalayan griffon ride the thermals along the ridges. The walk back down takes an hour or so, and the afternoon is free to rest, read and watch the light change on the mountain.",
        "The day also does the work of acclimatisation, and your guide uses it to check the group before the descent. Overnight camping at Saipal Base Camp.",
      ),
    },
    {
      title: "Trek from Saipal Base Camp (4,100 m) to Khahare (2,550 m)",
      elevation: "2,550 m",
      accommodation: "Khahare",
      placeDescription: KHAHARE_PLACE,
      ...KHAHARE,
      html: p(
        "A long descent, retracing two days of the ascent in one.",
        "The trail goes back down the moraine and pasture to <strong>Dotale (3,300 m)</strong>, where the group stops for lunch, and then on down through the forest beside the Ghatganga Khola. Losing more than 1,500 m in a day is hard on the knees, and poles make a real difference on the steep sections.",
        "Coming down is the time to take in the forest properly: on the way up most people are watching their footing and their breathing. The air thickens, the birdsong returns, and the river grows louder as the valley narrows.",
        "<strong>Khahare (2,550 m)</strong> in the late afternoon, at the same riverside camp as on the way in. Around 6–7 hours. Overnight camping at Khahare.",
      ),
    },
    {
      title: "Trek from Khahare (2,550 m) over the Dhalaun Pass (2,970 m) to Dhalaun (2,350 m)",
      elevation: "2,350 m",
      accommodation: "Dhalaun",
      placeDescription: DHALAUN_PLACE,
      ...DHALAUN,
      html: p(
        "Out of the Saipal valley and back among the villages.",
        "A pleasant morning walk down the Ghatganga brings the group back to <strong>Kakarkot (2,190 m)</strong>, the first houses in four days. From the village the trail climbs back up through the forest to the <strong>Dhalaun Pass (2,970 m)</strong> for a last look north towards the mountain.",
        "The descent on the far side is steep but short, and <strong>Dhalaun (2,350 m)</strong> is reached in the early afternoon, in time for tea and a wander through the village.",
        "With the high country behind you there is time to talk, through your guide, with the families who hosted the group on the way in, and to see the village at work in the fields in the late light. Around 6 hours. Overnight in a homestay or camp at Dhalaun.",
      ),
    },
    {
      title: "Trek from Dhalaun (2,350 m) to Sunpani (2,080 m)",
      elevation: "2,080 m",
      accommodation: "Sunpani",
      placeDescription: SUNPANI_PLACE,
      ...SUNPANI,
      html: p(
        "Back across the hills the way the group came.",
        "The trail retraces the route south across the heads of the side valleys and along the ridge, through forest and terraced farmland. Walking it a second time, without the anticipation of the mountain ahead, is a chance to notice the villages: the threshing floors, the water mills on the streams, and the small shrines at every spring.",
        "The crops will have moved on even in the time you have been in the valley, and in autumn the terraces are busy with the harvest.",
        "<strong>Sunpani (2,080 m)</strong> in the afternoon, for the last night on the trail. The crew often marks it with a better dinner than usual. Around 5 hours. Overnight in a homestay or camp at Sunpani.",
      ),
    },
    {
      title: "Trek to Talkot (1,750 m) and Drive to Chainpur (1,270 m)",
      elevation: "1,270 m",
      accommodation: "Chainpur",
      placeDescription: CHAINPUR_PLACE,
      ...CHAINPUR,
      html: p(
        "The last walking of the trek, and back to the road.",
        "A morning's walk down through the terraces brings the group to <strong>Talkot (1,750 m)</strong>, where the jeep is waiting. Around three hours, mostly downhill on familiar ground.",
        "This is where the porters and the kitchen crew finish, and where tips are given. On a trek where the crew has carried the tents, the food and the kitchen up to the foot of a 7,000 m peak and back, the farewell is a warm one.",
        "The drive back to <strong>Chainpur (1,270 m)</strong> takes about two hours. A hotel room, a hot shower and mobile signal for the first time in more than a week. Overnight in Chainpur.",
      ),
    },
    {
      title: "Drive from Chainpur (1,270 m) to Dhangadhi (109 m)",
      elevation: "109 m",
      accommodation: "Dhangadhi",
      placeDescription: DHANGADHI_PLACE,
      ...DHANGADHI,
      html: p(
        "The long drive back to the plains, retracing the road through the far-western hills.",
        "Ten to eleven hours on the road again: down the Seti valley, over the ridges of the middle hills to Dadeldhura, and down through the forest to the flat, green Terai. It is a long day, but the hill scenery on the upper section is fine, and the road is quiet for most of the way.",
        "The change in climate on the way down is dramatic — from cool hill air to the heat of the plains in a few hours — and a good reminder of how much of Nepal lies between the mountains and the border.",
        "<strong>Dhangadhi (109 m)</strong> in the evening. Overnight in Dhangadhi.",
      ),
    },
    {
      title: "Fly from Dhangadhi (109 m) to Kathmandu (1,400 m)",
      elevation: "1,400 m",
      accommodation: "Kathmandu",
      placeDescription: KTM_RETURN_PLACE,
      ...KATHMANDU,
      html: p(
        "A flight of a little over an hour back across the country, with the whole Nepal Himalaya out of the windows on a clear day.",
        "It is a good flight for putting the trek in context: the ranges pass one after another — Api and Saipal in the far west first, then the peaks of Dolpo, Dhaulagiri, Annapurna, Manaslu and Ganesh — and you can see just how far west you have been.",
        "Our team meets you at the domestic terminal in <strong>Kathmandu (1,400 m)</strong> and transfers you to your hotel, where the trek ends.",
        "The rest of the day is yours; after two weeks in the far west, Thamel will feel extremely busy. If you would like us to book your hotel nights in Kathmandu or your airport transfer for the flight home, add them when you book.",
      ),
    },
  ],
};
