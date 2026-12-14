/**
 * Creates the Privacy Policy and Terms and Conditions as CMS pages (Admin →
 * Pages), at the slugs lib/legal-pages.ts links to, as drafts for the owner to
 * review and publish. A page that already exists is left alone, so running
 * this again never overwrites text edited in the admin.
 *
 * Also redirects /terms-and-conditon (a misspelling) to the terms.
 *
 *   npx tsx scripts/create-legal-pages.mts
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";

const EMAIL = "info@greencompasstreks.com";
const PHONE = "+977 9864379436";

const contact = `<p>Green Compass Treks, Lakeside, Pokhara, Nepal<br>Email: <a href="mailto:${EMAIL}">${EMAIL}</a><br>Phone and WhatsApp: ${PHONE}</p>`;

const privacy = `
<p>This policy explains what personal information Green Compass Treks collects when you use this website, send us an enquiry or book a trip, why we need it, who we share it with and the choices you have. If anything is unclear, email us at <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>

<h2>Who we are</h2>
<p>Green Compass Treks is a trekking and tour company based in Lakeside, Pokhara, Nepal. We are responsible for the personal information described in this policy.</p>

<h2>Information we collect</h2>
<h3>When you book a trip</h3>
<p>Our booking form asks for your full name, email address, phone number, nationality and age, and lets you add an emergency contact and special requests. Special requests can include dietary needs or medical conditions: share only what you want us to know so that we can look after you on the trip.</p>
<p>Before the trip we may ask for further details we need to arrange it, such as a copy of your passport for trekking permits, your flight times and your travel insurance details.</p>
<h3>When you contact us</h3>
<p>If you write to us through the contact form, by email, by phone or on WhatsApp, we keep your name, contact details, country and what you tell us, so that we can reply and plan your trip.</p>
<h3>When you create an account</h3>
<p>An account lets you see your bookings and invoices. We keep your name, your email address and your password, which is stored only in scrambled (hashed) form that we cannot read. If you sign in with Google, Google shares your name, email address and profile picture with us; we never see your Google password.</p>
<h3>Payments</h3>
<p>We do not store card numbers on this website. When you pay by card, your card details are handled by the bank or payment provider that processes the payment. We keep a record of what you have paid and what is still due.</p>
<h3>When you browse this website</h3>
<p>To count visits and learn which pages are useful, the website keeps a random visitor ID in your browser's local storage. It is not linked to your name or email. With it we record the pages you view, the site that sent you here, your type of device and browser, and your country, worked out from your IP address. We also use Vercel Web Analytics, which counts page views without cookies. When something fails on our server, an error-reporting service (Sentry) records technical details of the request so that we can fix it.</p>

<h2>Cookies</h2>
<p>We use cookies only to sign you in to your account and keep it secure. We do not use advertising cookies or track you across other websites. Some pages show maps from Mapbox or videos from YouTube: when these load, those services receive your IP address and may set their own cookies under their own privacy policies.</p>

<h2>How we use your information</h2>
<ul>
<li>To plan and run your trip: reserving guides, porters, lodges, hotels, transport and domestic flights, and obtaining your trekking permits.</li>
<li>To keep you safe: your emergency contact and any health information you share help us act quickly if something goes wrong.</li>
<li>To answer your questions and send booking confirmations, invoices and information before your trip.</li>
<li>To keep the accounting and tax records that Nepali law requires.</li>
<li>To understand how this website is used and improve it.</li>
</ul>
<p>We do not sell your personal information.</p>

<h2>Who we share it with</h2>
<p>We share only what each of them needs:</p>
<ul>
<li>The people and businesses who deliver your trip: our guides and porters, lodges and hotels, transport companies and airlines.</li>
<li>Government offices that issue permits, such as the Nepal Tourism Board and national park and conservation area offices, and the authorities when the law requires it.</li>
<li>In an emergency: your insurer, rescue and helicopter operators, and hospitals.</li>
<li>The companies that run this website for us: hosting (Vercel), database (Supabase), email (Google), images (Cloudinary), caching (Upstash) and error reporting (Sentry). They use the information only to provide their service to us.</li>
</ul>
<p>Some of these companies store data on servers outside Nepal.</p>

<h2>How long we keep it</h2>
<p>We keep booking and payment records for as long as Nepali accounting and tax law requires. We keep enquiries for as long as we need them to answer you and to handle a booking that follows. Account details are kept until you ask us to close your account. Visitor statistics are kept for about nine weeks.</p>

<h2>Your rights</h2>
<p>You can ask us at any time for a copy of the personal information we hold about you, and ask us to correct it or delete it. We will do so unless the law requires us to keep it, for example booking records needed for our accounts. You can remove the visitor ID at any time by clearing this website's data in your browser. To make a request, email <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>

<h2>Children</h2>
<p>Trips for anyone under 18 must be booked by a parent or guardian, who gives us the child's details.</p>

<h2>Security</h2>
<p>This website uses an encrypted connection (HTTPS), passwords are stored hashed, and only our team can see booking details. No system is completely secure, so please tell us straight away if you think your account has been misused.</p>

<h2>Changes to this policy</h2>
<p>We update this page whenever the way we handle personal information changes. The date at the top of the page shows when it last changed.</p>

<h2>Contact us</h2>
${contact}
`.trim();

const terms = `
<p>These terms apply to every trek, tour, climb and activity you book with Green Compass Treks, and to your use of this website. Please read them before you book: by paying a deposit you accept them. If anything is unclear, ask us before you book.</p>

<h2>About us</h2>
<p>Green Compass Treks is a trekking and tour company based in Lakeside, Pokhara, Nepal, registered with the Nepal Tourism Board and a member of the Trekking Agencies' Association of Nepal (TAAN). In these terms, "we" and "us" mean Green Compass Treks, and "you" means everyone travelling on a booking and the person who makes it.</p>

<h2>Booking and deposit</h2>
<ul>
<li>Your booking is confirmed when we have received a deposit of 10% of the trip price and have confirmed the booking to you in writing.</li>
<li>The person who makes a booking confirms that everyone on it accepts these terms, and that anyone under 18 is travelling with a parent or guardian.</li>
<li>Please check your confirmation and tell us straight away if any detail is wrong, such as the spelling of a name or a date: permits are issued in the names you give us.</li>
</ul>

<h2>Prices and payment</h2>
<ul>
<li>Prices are per person in US dollars. The price per person depends on the size of your group, as shown in the pricing table on each trip page.</li>
<li>What the price includes, and what it does not, is listed on each trip page and in your booking confirmation.</li>
<li>The balance is due before the trip starts, by the date given in your booking confirmation.</li>
<li>Once your booking is confirmed we will not raise its price, unless a government fee, tax or permit cost, or a domestic airfare, changes after you booked. We will show you any such change.</li>
</ul>

<h2>Cancellation and refunds</h2>
<p>A trek, tour or activity is a service, so it cannot be returned once it has started. If plans change before departure, this is what happens.</p>
<h3>If you cancel</h3>
<ul>
<li>Tell us by email. Your cancellation takes effect on the day we receive it.</li>
<li>The 10% deposit is not refundable, because we use it to reserve your guides, permits and accommodation.</li>
<li>Anything you have paid beyond the deposit is refunded, less any costs we have already paid for you and cannot get back, such as permits, domestic flights and hotel bookings. We will show you these costs.</li>
<li>Once a trip has started, nothing is refunded for days or services you do not use, including if you leave early.</li>
</ul>
<h3>If we cancel</h3>
<ul>
<li>If we cancel your trip before departure for a reason within our control, you can choose a full refund of everything you have paid, or move to another date or trip.</li>
<li>If a trip cannot go ahead because of an event outside our control (see below), we will offer you another date or route, or refund what you have paid less any costs we have already paid for you and cannot get back.</li>
</ul>

<h2>Changing your booking</h2>
<p>If you want to change your dates or your trip, ask us as early as you can. We will do our best to make the change, subject to availability. Any extra cost the change causes, such as a new flight or permit, is paid by you, and a different trip may have a different price.</p>

<h2>Changes during the trip</h2>
<p>Trekking in the Himalaya depends on weather, trail conditions and flights. Your guide may change the route, the itinerary or the pace, or turn back, when your safety or the group's requires it: for example in bad weather, after a landslide, or if someone shows signs of altitude sickness. The guide's decisions on safety are final.</p>
<p>Flights to and from mountain airstrips such as Lukla are often delayed or cancelled by weather. Extra costs caused by such delays, such as more nights in a hotel, meals, a helicopter or a new flight, are paid by you, and days lost are not refunded. We recommend keeping one or two spare days at the end of your trip.</p>

<h2>Events outside our control</h2>
<p>We are not responsible for changes to a trip, or for failing to provide part of it, when this is caused by events we cannot reasonably control, such as natural disasters, extreme weather, landslides, epidemics, strikes, political unrest, government orders or cancelled flights.</p>

<h2>Travel insurance</h2>
<p>You must have travel insurance for the whole trip that covers medical treatment and emergency evacuation, including helicopter rescue, up to the highest altitude of your trip. Please send us your policy details before departure. If you need rescue or treatment and your insurer does not pay, the cost is yours.</p>

<h2>Health and fitness</h2>
<ul>
<li>You are responsible for being fit enough for the trip you choose. Each trip page gives its difficulty and highest altitude; ask us if you are unsure.</li>
<li>Before you book, tell us about any medical condition, injury or medication that may affect you on the trip. We recommend seeing a doctor before travelling to high altitude.</li>
<li>If your guide judges that you cannot continue safely, you may be asked to descend or leave the trip. The part you do not complete is not refunded, and any extra costs are yours.</li>
</ul>

<h2>Passports, visas and permits</h2>
<p>You are responsible for having a valid passport and a Nepal visa, and for meeting any health requirements for entering Nepal. We obtain the trekking permits that the trip page lists as included, using the details you give us.</p>

<h2>Your responsibilities</h2>
<p>Please follow your guide's safety instructions, respect local people, customs and the environment, and follow the laws of Nepal. We may end the trip, without a refund, for anyone whose behaviour puts others at risk or seriously disrupts the group.</p>

<h2>Our responsibility</h2>
<p>We arrange every part of your trip with reasonable care, using guides, porters, lodges and transport providers we trust. Some services, such as airlines and hotels, are run by other companies under their own terms, and we are not responsible for what they do or fail to do. As far as the law allows, our total liability to you for any claim is limited to the amount you paid us for the trip.</p>

<h2>Complaints</h2>
<p>If something is not right during the trip, tell your guide straight away so that it can be put right on the spot. If it is not resolved, email us and we will look into it.</p>

<h2>Using this website</h2>
<p>We work to keep the information on this website accurate and up to date, but trip details, prices and availability can change: your booking confirmation sets out what you have booked. The text on this website, and the photos we have taken, belong to Green Compass Treks and may not be copied without our permission. Our <a href="/privacy-and-policy">Privacy Policy</a> explains how we handle your personal information.</p>

<h2>Governing law</h2>
<p>These terms are governed by the laws of Nepal, and any dispute will be decided by the courts of Nepal.</p>

<h2>Changes to these terms</h2>
<p>We may update these terms from time to time. Your booking is covered by the terms published on this page on the day it was confirmed. The date at the top of the page shows when they last changed.</p>

<h2>Contact us</h2>
${contact}
`.trim();

const PAGES = [
  {
    slug: "privacy-and-policy",
    title: "Privacy Policy",
    heroDescription: "What we collect when you book, enquire or browse, why we need it, who we share it with and your rights.",
    metaTitle: "Privacy Policy",
    metaDescription:
      "How Green Compass Treks collects, uses and protects your personal information when you book a trek, contact us or use this website.",
    content: privacy,
  },
  {
    slug: "terms-and-conditions",
    title: "Terms and Conditions",
    heroDescription: "Booking, payment, cancellation and refund terms for every trek, tour and activity with Green Compass Treks.",
    metaTitle: "Terms and Conditions",
    metaDescription:
      "Booking, deposit, cancellation and refund terms for treks, tours and climbs with Green Compass Treks in Nepal, plus insurance and safety rules.",
    content: terms,
  },
];

async function main() {
  for (const page of PAGES) {
    const existing = await prisma.page.findUnique({ where: { slug: page.slug }, select: { status: true } });
    if (existing) {
      console.log(`/${page.slug}: already exists (${existing.status}), left unchanged`);
      continue;
    }
    await prisma.page.create({ data: { ...page, status: "draft" } });
    console.log(`/${page.slug}: created as a draft`);
  }

  const typo = "/terms-and-conditon";
  const redirect = await prisma.legacyRedirect.findUnique({ where: { oldPath: typo }, select: { newPath: true } });
  if (redirect) {
    console.log(`${typo}: redirect already exists → ${redirect.newPath}`);
  } else {
    await prisma.legacyRedirect.create({ data: { oldPath: typo, newPath: "/terms-and-conditions", permanent: true } });
    console.log(`${typo}: now redirects to /terms-and-conditions`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
