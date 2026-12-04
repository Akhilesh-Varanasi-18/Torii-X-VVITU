// Events shown in the "Moments That Define Us" section (components/vvitu/events.jsx).
//
// HOW TO ADD OR EDIT AN EVENT
// ---------------------------
// Add an object to the array below. The carousel and the detail view are built
// entirely from this data, in this order.
//
//   id                URL-safe slug, unique per event.
//   title             Full event title.
//   category          Short label shown as a pill ("Inauguration", "Hackathon"…).
//   date              ISO date, YYYY-MM-DD. Formatted automatically.
//   venue             Where it happened.
//   shortDescription  One or two sentences. Shown on the carousel card and as
//                     the lead paragraph of the detail view.
//   longDescription   Array of paragraphs: the full story of the event.
//   highlights        Array of short bullet points: what was done.
//   stats             Optional, up to 3 { value, label } tiles ("1,200+" / "Students").
//   tags              Small keyword pills.
//   cover             The best photo of the event, 16:9. Used on the carousel
//                     card and at the top of the detail view.
//   layout            Optional. 'portrait' when most photos are portraits (4:5):
//                     they are then shown whole in 4:5 tiles (two large, then a
//                     row of smaller ones) instead of being cropped.
//   photos            3 to 5 more photos, laid out automatically:
//                       photos[0]      square tile (a square photo fits best)
//                       photos[1..2]   two 16:9 tiles stacked beside it
//                       photos[3]      5 photos in total: a wide cinematic strip
//                       photos[3..4]   6 photos in total: a pair of 16:9 tiles
//                     Any photo shape works; it is cropped to fill its slot.
//                     Add { src, position: 'center 30%' } instead of a plain
//                     path to choose which part of a photo stays in view.
//
// Photos live in public/assets/images/vvitu/events/<id>/ (cover.webp, 1.webp…).
// Recommended: cover 1600×900, other photos about 1400px on the long side.
//
// Most events are now added from the admin panel (Admin → Events) instead,
// which stores them in MongoDB with their photos — no deploy needed. An event
// written here is copied into the database the first time an admin opens
// Events, and from then on the database copy is the one that is shown and
// edited (see lib/events-store.js).
//
// WHY THIS LIST IS EMPTY
// This section was ported from the NGI × ToriiMinds site, whose eleven
// built-in events all happened on the NGI campus — the copy names NGI and
// Nagarjuna College and the photos are of that campus. Renaming them to VVITU
// would publish events that never happened here, and keeping them as-is would
// show another college's events on VVITU's site, so neither was carried over.
// Until the first VVITU event is published the section shows its empty state
// (see `EventsEmpty` in events.jsx). The NGI originals, if ever needed as a
// template, are in that project's components/ngi/events-data.js.

const IMG = '/assets/images/vvitu/events';

// Helper for built-in entries: photosOf('my-event', 4) expects
// public/assets/images/vvitu/events/my-event/cover.webp and 1.webp … 4.webp.
// eslint-disable-next-line no-unused-vars
const photosOf = (slug, count) => ({
    cover: `${IMG}/${slug}/cover.webp`,
    photos: Array.from({ length: count }, (_, i) => `${IMG}/${slug}/${i + 1}.webp`),
});

const eventsData = [];

// Always shown newest first, whatever order the entries above are written in.
export default [...eventsData].sort((a, b) => b.date.localeCompare(a.date));
