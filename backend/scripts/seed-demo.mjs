#!/usr/bin/env node
/**
 * Creates demo accounts, follows and places through the public API.
 * Used for the App Review demo account and for App Store screenshots.
 *
 *   DEMO_PASSWORD='choose-a-password' node scripts/seed-demo.mjs https://your-app.vercel.app/api
 *
 * It only talks to the HTTP API, so it needs no database access, and it doubles as an end-to-end
 * check of a fresh deployment. Running it again is safe: existing accounts are logged in and
 * places are only added to accounts that have none.
 */

const API = (process.argv[2] ?? '').replace(/\/$/, '');
const PASSWORD = process.env.DEMO_PASSWORD ?? '';

if (!API.startsWith('http') || PASSWORD.length < 8) {
  console.error('Usage: DEMO_PASSWORD=<at least 8 characters> node scripts/seed-demo.mjs <API URL ending in /api>');
  process.exit(1);
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, data: json.data, error: json.error };
}

async function account({ email, firstName, lastName, bio }) {
  let res = await call('POST', '/auth/register', { body: { email, password: PASSWORD, firstName, lastName } });
  if (res.status === 409) {
    res = await call('POST', '/auth/login', { body: { email, password: PASSWORD } });
  }
  if (!res.data?.token) {
    throw new Error(`Could not sign in as ${email}: ${res.status} ${res.error ?? ''}`);
  }

  const user = { email, token: res.data.token, id: res.data.user.id };
  if (bio) await call('PUT', '/users/profile', { token: user.token, body: { bio } });
  return user;
}

/** `from` asks to follow `to`, and `to` approves unless `pendingOnly` is set. Both steps are safe to repeat. */
async function follow(from, to, { pendingOnly = false } = {}) {
  await call('POST', `/users/${to.id}/follow`, { token: from.token });
  if (!pendingOnly) await call('POST', `/users/${from.id}/follower`, { token: to.token });
}

/**
 * Saves the places a demo account does not have yet, and gives a city to the ones saved before places
 * had one, so running the seed again brings older demo data up to date. Returns every place by name.
 */
async function addPlaces(user, places) {
  const existing = (await call('GET', '/places', { token: user.token })).data ?? [];
  for (const saved of existing) {
    const city = places.find((p) => p.name === saved.name)?.city;
    if (city && !saved.city) await call('PUT', `/places/${saved.id}`, { token: user.token, body: { city } });
  }

  const byName = new Map(existing.map((p) => [p.name, p]));
  for (const place of places.filter((p) => !byName.has(p.name))) {
    const res = await call('POST', '/places', { token: user.token, body: place });
    if (res.status !== 201) throw new Error(`Could not save "${place.name}": ${res.status} ${res.error ?? ''}`);
    byName.set(place.name, res.data);
  }
  return byName;
}

const reviewer = await account({
  email: 'appreview@example.com',
  firstName: 'App',
  lastName: 'Review',
  bio: 'Demo account for App Review',
});
const ayse = await account({ email: 'ayse.demo@example.com', firstName: 'Ayşe', lastName: 'Demo', bio: 'Coffee and long walks by the sea' });
const mert = await account({ email: 'mert.demo@example.com', firstName: 'Mert', lastName: 'Demo', bio: 'Museums, views and good food' });
const zeynep = await account({ email: 'zeynep.demo@example.com', firstName: 'Zeynep', lastName: 'Demo' });

// The reviewer, Ayşe and Mert all follow each other
for (const [a, b] of [
  [ayse, reviewer],
  [mert, reviewer],
  [ayse, mert],
]) {
  await follow(a, b);
  await follow(b, a);
}
// Left waiting so the reviewer can see and answer a follow request
await follow(zeynep, reviewer, { pendingOnly: true });

await addPlaces(reviewer, [
  { name: 'Karaköy Güllüoğlu', city: 'İstanbul', category: 'Restaurant', latitude: 41.0225, longitude: 28.9779, favoriteFood: 'Fıstıklı baklava', notes: 'Best baklava in town, go early.' },
  { name: 'Maçka Parkı', city: 'İstanbul', category: 'Park', latitude: 41.0446, longitude: 28.9936, notes: 'Quiet and green, good for a Sunday walk.' },
]);

const aysePlaces = await addPlaces(ayse, [
  { name: 'Kronotrop', city: 'İstanbul', category: 'Cafe', latitude: 41.0315, longitude: 28.9822, favoriteDrink: 'Filtre kahve', favoriteFood: 'Cheesecake', notes: 'Sessiz, çalışmak için ideal. Hafta sonu kalabalık oluyor.' },
  { name: 'Moda Sahili', city: 'İstanbul', category: 'Park', latitude: 40.9809, longitude: 29.0254, notes: 'Gün batımında yürüyüş için en güzel yer.' },
  // App Review usually happens in California: places near Cupertino show what's nearby from people you follow
  { name: 'Apple Park Visitor Center', city: 'Cupertino', category: 'Attraction', latitude: 37.3327, longitude: -122.0053, notes: 'Nice view of the campus from the terrace.' },
]);

const mertPlaces = await addPlaces(mert, [
  { name: 'Kronotrop Cihangir', city: 'İstanbul', category: 'Cafe', latitude: 41.0316, longitude: 28.9823, favoriteDrink: 'Cortado', notes: 'Kahve harika ama oturacak yer az.' },
  { name: 'Galata Kulesi', city: 'İstanbul', category: 'Attraction', latitude: 41.0256, longitude: 28.9741, notes: 'Gün batımından önce git, sıra kısalıyor.' },
  { name: 'Cupertino Memorial Park', city: 'Cupertino', category: 'Park', latitude: 37.3239, longitude: -122.0444, notes: 'Great for a walk around the pond.' },
  // A second city, so Mert's profile shows more than one city map
  { name: 'Kuğulu Park', city: 'Ankara', category: 'Park', latitude: 39.9017, longitude: 32.8612, notes: 'Kuğuları izle, karşıdaki kahvecide otur.' },
  { name: 'Anıtkabir', city: 'Ankara', category: 'Attraction', latitude: 39.9255, longitude: 32.8369, notes: 'Sabah erken git, nöbet değişimini kaçırma.' },
]);

for (const place of [aysePlaces.get('Moda Sahili'), mertPlaces.get('Galata Kulesi')].filter(Boolean)) {
  await call('POST', `/places/${place.id}/favorite`, { token: reviewer.token });
}

const follows = await call('GET', '/follows', { token: reviewer.token });
const nearby = await call('GET', '/places/nearby?lat=41.03&lng=28.98&radius=10000', { token: reviewer.token });
const feed = await call('GET', '/feed', { token: reviewer.token });

console.log('Demo data is ready.');
console.log(`  Sign in: ${reviewer.email} / (the DEMO_PASSWORD you chose)`);
console.log(
  `  Follows ${follows.data?.following?.length ?? 0}, followed by ${follows.data?.followers?.length ?? 0}, ` +
    `${follows.data?.requests?.length ?? 0} request waiting`
);
console.log(`  Places around Istanbul from people the reviewer follows: ${nearby.data?.length ?? 0}`);
console.log(`  Places in the feed: ${feed.data?.places?.length ?? 0}`);
