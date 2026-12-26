# Casalume

Homes in Lisbon, where you draw your own area on the map and book a viewing by the hour. React, TypeScript, MapLibre and Supabase.

[![Watch the promo](media/preview.webp)](media/promo.mp4)

[Watch the full promo, with sound](media/promo.mp4)

![Casalume](media/cover.png)

## What's in it

- A map you can draw on. Circle the streets you like and the list keeps only the homes inside, while the rest of the city fades.
- Filters for renting or buying, neighbourhood, price, bedrooms and features. All of them, the drawn area too, live in the address, so a search can be shared.
- A page for each home with its photos, everything you pay before the keys, the energy rating and where it is.
- Viewings by the hour. Pick a day, pick a free hour, and you get a ticket with the agent's name and a file for your calendar.
- Saved homes, your viewings, and cancelling one.
- A desk for the agency: the diary of all three agents, and one switch to reserve or let a home.
- Works by keyboard, at 320 pixels wide, without the map if it can't load, and calmly for people who ask for less motion.

## Running it

```
npm install
npm run dev
```

That starts the demo, with everything kept in the browser. To put a real backend behind it, create a Supabase project, run `supabase/migrations` and then `supabase/seed.sql` against it, and fill in the two values from `.env.example`. The key is the publishable one. There is no service key anywhere.

The agency's desk is open in the demo. With Supabase it asks for an email and password, and only people linked in the `agents` table get in.

## One agent, one place

An agent can't be at two doors at once, and neither can a visitor. Both are unique indexes in Postgres, so they hold even when two people press the button in the same second. `book_viewing` also checks that the hour is one the agency works, that it's still ahead in Lisbon, and that the home is still free, and it says which of those was wrong.

Every booking carries an id made in the browser, so sending it twice makes one viewing. When a home is let or sold, the viewings still to come are called off in the same step, and each visitor sees why.

Visitors can't read anyone's bookings. The site only gets the list of hours that are taken, without names.

## Tests

```
npm test
npm run test:db
```

The first covers the drawn area, filters, hours and costs. The second runs the real migration and seed on PGlite, so it needs no server. `film/check.mjs` walks the running site through eight widths, the keyboard, a race for one hour, a missing map, broken storage and reduced motion.

## Good to know

- The agency, the agents, the homes and their prices are invented. The streets are real, and nobody there is letting anything here.
- Some homes share an interior photo.
- No email or text is sent. The ticket stays on the device that booked it.
- The map needs a connection. Without one, the list still works.
- The Supabase side is covered by the SQL tests. It has not been run against a hosted project.
- Checked in Chrome, on a desktop and at phone sizes. Not yet in Safari or on a real phone.

## Credits

Map tiles by [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org), data from [OpenStreetMap](https://www.openstreetmap.org/copyright). The typeface is Hanken Grotesk, under the Open Font License. Photos from Unsplash, by [@freguesiadeestrela](https://unsplash.com/@freguesiadeestrela), [@lorinboth](https://unsplash.com/@lorinboth), [@wedesignmarbella](https://unsplash.com/@wedesignmarbella), [@diegogarcia](https://unsplash.com/@diegogarcia), [@annadziubinska](https://unsplash.com/@annadziubinska), [@tompeham](https://unsplash.com/@tompeham), [@bipow](https://unsplash.com/@bipow), [@johnfo](https://unsplash.com/@johnfo), [@huynguyen_pch](https://unsplash.com/@huynguyen_pch), [@adryan_studio](https://unsplash.com/@adryan_studio), [@prydumanodesign](https://unsplash.com/@prydumanodesign), [@minhphamdesign](https://unsplash.com/@minhphamdesign), [@collovhome](https://unsplash.com/@collovhome), [@jsnbrsc](https://unsplash.com/@jsnbrsc), [@medeadza](https://unsplash.com/@medeadza), [@lotusdnp](https://unsplash.com/@lotusdnp), [@spacejoy](https://unsplash.com/@spacejoy), [@martzzl](https://unsplash.com/@martzzl), [@poojanclicks](https://unsplash.com/@poojanclicks), [@eladepure](https://unsplash.com/@eladepure), [@itsbilalmn](https://unsplash.com/@itsbilalmn), [@weekendtripcreator](https://unsplash.com/@weekendtripcreator), [@iulialexandra](https://unsplash.com/@iulialexandra).

`film/` holds the scripts that recorded the promo from the real site, frame by frame.
