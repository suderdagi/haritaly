# Haritaly

Haritaly is a social map app. You save the places you love (a café, a park, a restaurant) with notes and photos, and you see the places the people you follow love around you. There are no ratings or bad reviews: a place is on the map because someone liked it, and the more people saved it, the more it says.

The repository has two parts:

| Folder | What it is | Stack |
| --- | --- | --- |
| [`backend/`](backend) | REST API and website (shared city maps, privacy policy, terms, support) | Next.js 15 route handlers, TypeScript, Prisma, PostgreSQL, JWT, Zod, Vitest, OpenAI API, Vercel Blob |
| [`mobile/`](mobile) | iOS / Android app | React Native, Expo 54, Expo Router, react-native-maps, Reanimated, Gesture Handler, Bottom Sheet, EAS Build |

## Features

- Sign up and log in with email and password (bcrypt + JWT); repeated wrong passwords lock sign-in for 15 minutes
- Save a place where you are, where you dropped a pin, or anywhere you find with the location picker (address search or moving a pin), with category, favorite food/drink, notes and photos
- Share a place with your followers or keep it private, visible only to you
- Edit or delete your own places
- **Usernames:** everyone has a @username, made from their name at sign-up and changeable in Edit Profile. Other people see names and usernames only; email addresses are never sent to them
- **Profile photo:** take one with the front camera or choose one in Edit Profile, framed as a square and shrunk to 512 px. It shows wherever your avatar does: your profile, search, the feed and the map. Without one, your initials stand in
- **Following:** find people by name, @username or full email address and follow them to see the places they share. Following is one-way and every account starts private, so a follow waits for approval unless the account is public; approve or decline requests, follow someone back and remove followers. Profiles show places, followers and follows, and stay locked until you follow
- **The map:** Apple's muted map style with markers that tell your places (solid eucalyptus) from those of people you follow (lavender edge with their avatar) and show the category; a place saved by several people becomes one marker, and its sheet shows what each of them said; markers close together merge into clusters; search, an All / Yours / Following switch, category filters, and a floating sheet with the places around you
- **Feed:** the places the people you follow saved lately, newest first. Someone's places from one day share a card ("Mert · Yesterday · saved 3 places") with each place's photo, note and what to order, and a heart to keep it in favorites. New places slide in on top when you come back to the tab, older ones load as you scroll
- **City maps:** every profile opens with a row of city cards (İstanbul, Ankara, Paris), each a little illustrated map of that person's places in the city; tapping one opens their city map. The app files each place under its city when it is saved (the province in Turkey), and fills in older places in the background
- **Yine gittim (I went again):** one tap on your own place counts going back to it; the place shows how often you've been and when last, and your followers see "been 4 times" on the place and in the feed. A second tap the same day offers to take it back
- **Year in review:** through December and January the profile offers a look back at the year: how many places you saved and in how many cities, the months as columns of dots (a dot per place), your city maps of the year, the kinds of places, your first place and the one you went back to most, and the year's photos, favorites and follows. The year starts at midnight in the phone's time zone, and it can be shared as a short text that never names a private place
- **Shared city maps:** share one of your city maps as a link anyone can open in a browser, without the app: a drawn map of your places in that city and a list with their notes, photos and what to order, each opening in Apple Maps or Google Maps. Pasted into WhatsApp or iMessage, the link shows a preview image of the map. Private places never appear, the page stays out of search engines, and you can stop sharing at any time; your profile marks the maps that have a link
- **Who recommended it:** every place leads with the person behind it: their avatar, "Mert's pick", their note and what to order; lists show how many people saved a place where other apps show stars
- See the places of people you follow in the area shown on the map; panning loads the places saved there
- Add your own places or theirs to favorites
- **AI summary:** one tap summarizes what you and the people you follow saved about a place (notes, favorite food and drinks) with an LLM, after the user agrees to share the notes with OpenAI (an answer belongs to one account: anyone else signing in on the phone is asked again)
- Places are only visible to you and your followers, unless you share a city map as a link, and private places only to you
- **Privacy & visibility:** one screen explains location access, sets who sees new places by default, makes the account public or private, and links to blocked people, the policies and account deletion. Location is explained before iOS asks, used only while the app is open, and never shown to anyone
- **Safety:** report a place or note and block its author from the map sheet or the place page, or block someone from their profile or when declining their request (blocking ends follows both ways, stops new ones and hides each other from search); manage blocked users
- **Account deletion** inside the app, which removes every place, photo and follow
- **Turkish and English:** the app follows the phone's language, from every screen, alert and VoiceOver label to the server's error messages and the iOS permission prompts

## Design

The app has its own design system: a warm neutral base (ivory, stone, charcoal) with four muted accents that each carry one meaning, a type scale on SF Pro, spacing, radius, shadow and motion tokens, and shared components. Every screen is built from them. See [docs/design-system.md](docs/design-system.md).

## Architecture

```
mobile (Expo)  ──HTTP/JSON + Bearer token──▶  backend (Next.js API)  ──Prisma──▶  PostgreSQL
```

**Backend layout**

```
backend/
├── prisma/
│   ├── schema.prisma        # User, Place, Visit, Photo, Follow, Favorite, SharedMap, LoginAttempt, AiSummary, Block, Report
│   └── migrations/
├── src/
│   ├── app/api/             # one folder per endpoint (route.ts)
│   ├── app/(site)/          # privacy, terms, support: public pages linked from the app and the App Store listing
│   ├── app/m/[slug]/        # a shared city map as a web page, and its link preview image
│   └── lib/
│       ├── http.ts          # requireAuth, ok/fail response helpers
│       ├── follows.ts       # following rules (follow, approve, remove, who sees whose places)
│       ├── places.ts        # who can see / change a place
│       ├── geo.ts           # Haversine distance, bounding box
│       ├── feed.ts          # newest places of the people you follow, a page at a time
│       ├── shared-maps.ts   # map links: share, stop, the public page's data, where its markers go
│       ├── llm.ts           # OpenAI client (fetch, structured JSON output, timeout)
│       ├── summaries.ts     # AI place summary: matching, prompt, validation, cache
│       ├── validators.ts    # Zod schemas for every request body
│       ├── storage.ts       # photo storage: checks the bytes are an image; Vercel Blob in production, local disk in development
│       ├── profile.ts       # the profile and its photo
│       ├── log.ts           # JSON log lines with email addresses masked
│       ├── blocks.ts        # blocking rules
│       ├── account.ts       # account deletion
│       └── errors.ts        # typed errors mapped to HTTP status codes
├── scripts/
│   ├── vercel-build.sh      # Vercel build: prisma migrate deploy + next build
│   └── seed-demo.mjs        # demo accounts and places through the API (App Review, screenshots)
└── tests/                   # unit + integration tests
```

Route handlers stay small: they authenticate, validate the input with Zod and call a function in `src/lib`. Business rules (for example "only the receiver can accept a request") live in `src/lib` so they are easy to test and reuse.

**How nearby search works**

Calculating the distance to every place in the database would get slow as the table grows. The `/places/nearby` endpoint first narrows the rows with a bounding box query on the indexed `latitude`/`longitude` columns, then calculates the exact distance with the Haversine formula only for those candidates, filters by radius and sorts by distance.

**How the feed pages**

`GET /api/feed` returns the shared places of the people you follow, newest first, 20 at a time. Pages are cut with a cursor, not an offset: each page ends with `nextCursor`, the time the last place was saved plus its ID, and the next page starts right after it. With an offset, someone saving a place while you scroll would push every later page down by one and show a place twice; the ID breaks ties between places saved in the same millisecond. An index on `(userId, createdAt)` serves the query. In the app, someone's places from one day share a card, and coming back to the tab merges the newest page on top without losing the reader's place further down.

**How following works**

Following is one-way: following someone shows you the places they share, and they see yours only if they follow you too. A `Follow` row is `PENDING` until the followed person approves it, unless their account is public, in which case it is `ACCEPTED` right away. Every account starts private, and making it public lets in everyone who was waiting. One rule decides what anyone sees: your own places, and the shared places of people whose follow you approved (`canSeePlacesOf` and `getFollowingIds` in `lib/follows.ts`). Blocking deletes follows both ways. The app first had mutual friendships; the migration that replaced them turned each friendship into two follows and each pending friend request into a follow request, so nobody's places became visible to anyone new.

**How shared maps work**

Sharing a city map creates a `SharedMap` row with your user, the city, the app's language and a random 10-character slug, so `/m/<slug>` can't be guessed or counted through; sharing the same city again returns the same link. The page is built on every visit from your places in that city that aren't private, so a new place shows up and a deleted or private one disappears right away. Stopping sharing deletes the row, and the link then says the map isn't shared anymore. The page shows what your followers already see, without your email: your name and bio, and for each place its notes, photos, what to order and a link to open it in Apple Maps or Google Maps. Markers are placed from the real coordinates (north up, longitude squeezed by latitude) and nudged apart until every number can be read. The link preview is a 1200×630 image drawn with `next/og` and a bundled Inter, in the sharer's language, because the apps that fetch it send none of their own. Pages carry `noindex`, and anyone can report a map from the link at the bottom.

**How the AI summary works**

People often save the same café separately, each with their own notes and favorites. `GET /api/places/:id/summary` turns those entries into a short summary:

1. **Find the entries.** Places saved by you or the people you follow within 100 m whose names match (`Kronotrop` matches `Kronotrop Cihangir`; case, Turkish characters and punctuation are ignored). Strangers' entries are never included.
2. **Build the prompt.** Other people are labeled "Friend 1", "Friend 2", so no names or emails are sent to the AI provider. The system prompt tells the model to use only the given entries and to treat them as data, not instructions.
3. **Ask for structured output.** The OpenAI request uses a JSON Schema (`summary`, `highlights`, `mustTry`), and the answer is validated again with Zod. A malformed answer returns 502 and is never cached.
4. **Cache it.** The result is stored in the `AiSummary` table, keyed by a SHA-256 hash of the prompt, model and prompt version. Opening the same place again costs no API call; when someone edits an entry, the hash changes and a fresh summary is generated.

Other details: a 15-second timeout, no API call when there is nothing to summarize, and the app only requests a summary when the user taps the button. The first time, the app explains what is sent to OpenAI and asks for permission (App Store guideline 5.1.2(i)); the choice can be changed in Profile. Without `OPENAI_API_KEY` the endpoint returns 503, `GET /api/config` reports `aiSummary: false` and the app hides the card. Tests mock the model and check permissions, matching, caching and validation.

**How the app speaks Turkish**

- Every text in the interface lives in [`mobile/src/i18n`](mobile/src/i18n). `en.ts` and `tr.ts` have the same keys, and the type check that CI runs fails if a Turkish key is missing. Texts with a name or a number in them are functions: `t.people.subtitle(3, 5)` is "3 followers · 5 following" or "3 takipçi · 5 takip".
- The language is the phone's first language, read with `expo-localization`: Turkish on a Turkish phone, English otherwise. iOS also offers both under Settings → Haritaly → Language.
- Turkish grammar is handled in [`turkish.ts`](mobile/src/i18n/turkish.ts): suffixes after a name follow vowel harmony ("Mert’in önerisi", "Ayşe’nin", "Burak’ı engelle"), and uppercase labels turn "i" into "İ", which the system's own uppercasing gets wrong.
- The server answers errors in English; [`serverErrors.ts`](mobile/src/i18n/serverErrors.ts) translates them, and a message it doesn't know falls back to the screen's own Turkish text.
- The iOS permission prompts are translated in [`mobile/locales/tr.json`](mobile/locales/tr.json), and the legal pages open at their Turkish section.
- Dates and distances follow the language: "21 Kas 2026", "1,2 km".

## API

All endpoints except register, login, health and config require `Authorization: Bearer <token>`.
Responses have the shape `{ "success": true, "data": ... }` or `{ "success": false, "error": "..." }`.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, returns a JWT; 429 after 10 wrong passwords for an email (or 50 from one address) in 15 minutes |
| GET / PUT / DELETE | `/api/users/profile` | Current user's profile with place, follower and follow counts / edit (`username` must be free; `isPublic: true` lets anyone follow without asking) / delete the account (`{ password }`) |
| POST / DELETE | `/api/users/profile/photo` | Upload a profile photo (multipart `photo`: a JPEG, PNG, WEBP or HEIC image up to 5 MB; the old one is deleted) / remove it. Both return the profile |
| GET | `/api/users/search?q=` | Find people to follow by name, @username or full email address, with how you and they follow each other |
| GET | `/api/users/:id` | Someone's profile: shared places, followers and follows, and how you follow each other |
| GET | `/api/users/:id/places?city=` | The shared places of someone you follow (all of them for yourself), optionally only those in one city |
| POST / DELETE | `/api/users/:id/block` | Block / unblock a user |
| GET | `/api/users/blocked` | Users I blocked |
| GET / POST | `/api/places` | My places / save a place (`isPrivate: true` keeps it to yourself) |
| GET / PUT / DELETE | `/api/places/:id` | Place details / edit / delete |
| GET | `/api/places/nearby?lat=&lng=&radius=` | Places nearby from people you follow |
| GET | `/api/places/search?q=` | Search my places and those of people I follow: names, addresses, cities, favorite dishes and drinks |
| GET / POST | `/api/places/:id/photos` | List / upload photos |
| GET | `/api/places/:id/summary` | AI summary of your entries and those of people you follow for this place |
| POST / DELETE | `/api/places/:id/favorite` | Add / remove favorite |
| POST | `/api/places/:id/report` | Report a place you can see (`{ reason }`) |
| GET | `/api/favorites` | My favorites |
| GET | `/api/feed?cursor=` | Shared places of people you follow, newest first, 20 at a time; pass `nextCursor` back for the next page |
| GET | `/api/follows` | Who you follow, who follows you, and the requests waiting either way |
| POST / DELETE | `/api/users/:id/follow` | Follow (`ACCEPTED` right away for a public account, `PENDING` otherwise) / unfollow or take back a request |
| POST / DELETE | `/api/users/:id/follower` | Approve someone's request / decline it or remove a follower |
| POST / DELETE | `/api/places/:id/visits` | "Yine gittim": count going back to your place (409 when already counted in the last 6 hours) / take back the latest visit. Every place carries `revisits: { count, lastAt }` |
| GET | `/api/recap?year=&timeZone=` | Your year: places by month, city and category, the first one and the one you went back to most, and the year's photos, favorites and follows, counted from midnight in `timeZone` (an IANA name such as `Europe/Istanbul`; UTC by default) |
| GET / POST | `/api/shared-maps` | Your city maps that have a link / share a city map as a web page at `/m/<slug>` (`{ city, language }`; sharing it again returns the same link) |
| DELETE | `/api/shared-maps/:slug` | Stop sharing a city map: its link stops working |
| GET | `/api/health` | Health check (includes database) |
| GET | `/api/config` | Optional features enabled on the server |

## Running locally

**Requirements:** Node.js 22 (20.19 or later also works), PostgreSQL 14+, and the Expo Go app or an iOS/Android simulator.

### Backend

```bash
cd backend
cp .env.example .env        # fill in DATABASE_URL, DIRECT_URL, JWT_SECRET (and OPENAI_API_KEY for AI summaries)
npm install
npx prisma migrate dev      # creates the tables
npm run dev                 # http://localhost:3000
```

### Mobile

```bash
cd mobile
cp .env.example .env        # point EXPO_PUBLIC_API_URL to the backend
npm install
npm start
```

On a physical phone, `localhost` means the phone itself, so use your computer's local IP address in `EXPO_PUBLIC_API_URL`. The App Store version of Expo Go only runs the newest Expo SDK, so to try this SDK 54 project on a phone use a simulator or an EAS build (TestFlight, or `eas build --profile preview` for an Android APK).

## Tests

```bash
cd backend && npm test   # the API
cd mobile && npm test    # the app's own logic
```

- **Unit tests** cover distance calculation, request validation, place name matching, the prompt and the LLM client (with a mocked `fetch`), calendar months in any time zone, recognizing images by their bytes, and the log format with its email masking.
- **Integration tests** call the real route handlers against a PostgreSQL database and check the main flows: auth, place permissions, following and follow requests, nearby search, the feed and its paging, shared maps and what their page reveals, favorites, going back to a place, the year in review, the AI summary (with the model mocked), profile photos, account deletion, blocking and reporting. Point `DATABASE_URL` to a separate test database, because the tests clear the tables.
- **App tests** (Vitest) cover the Turkish grammar the interface writes after names (Mert’in, İstanbul’da, Paris’te), the year in review's texts in both languages and its date logic, and how the sign-in token is kept in the Keychain and moved there from older versions.

GitHub Actions runs type checks, tests and the production build of the backend, and for the app a type check, its tests, an Expo SDK version check and a JavaScript bundle build, on every push to `main`.

## Deployment

### Backend on Vercel

The backend is a standard Next.js app, deployed from the `backend/` folder:

1. Import the repository on Vercel and set **Root Directory** to `backend`.
2. Add `JWT_SECRET` (a long random string) and `SUPPORT_EMAIL` in **Settings → Environment Variables**. Optionally add `OPENAI_API_KEY`.
3. In **Storage**, create a **Neon** Postgres database (region Frankfurt) and a **Blob** store with **Public** access, and connect both to the project. They add `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `BLOB_STORE_ID` (the Blob SDK signs in with the deployment's OIDC token; older stores add `BLOB_READ_WRITE_TOKEN` instead).
4. Redeploy. Check `https://<project>.vercel.app/api/health`.

[`vercel.json`](backend/vercel.json) runs [`scripts/vercel-build.sh`](backend/scripts/vercel-build.sh), which applies pending migrations with `prisma migrate deploy` before `next build`, but only for production deployments, so a preview deployment of an unmerged branch never changes the real database. Functions run in `fra1` (Frankfurt), next to the database.

Photos are stored in Vercel Blob because a serverless file system is read-only and reset on every deployment. Without a connected store (local development) they go to `public/uploads`. The app resizes photos to at most 1600 px (profile photos to a 512 px square) and uploads them one per request, which keeps each request below Vercel's 4.5 MB body limit. Profile photos go to the store's `avatars/` folder, place photos to `photos/`.

Demo data for App Review and screenshots is created through the public API, so it needs no database access:

```bash
cd backend
DEMO_PASSWORD='choose-a-password' node scripts/seed-demo.mjs https://<project>.vercel.app/api
```

### Reviewing reports

Reports are stored in the `Report` table. In the Neon SQL editor:

```sql
SELECT r.id, r.reason, r.details, r."createdAt", p.name, p.notes, p."userId"
FROM "Report" r JOIN "Place" p ON p.id = r."placeId"
WHERE r.status = 'OPEN' ORDER BY r."createdAt";

-- Remove the content and close the report
DELETE FROM "Place" WHERE id = <placeId>;   -- its reports are removed with it
UPDATE "Report" SET status = 'RESOLVED' WHERE id = <reportId>;
```

### App on the App Store (EAS)

The app is built and submitted with [EAS](https://docs.expo.dev/build/introduction/), so no Mac is needed:

```bash
cd mobile
npx eas-cli login
npx eas-cli init                 # links the project, adds extra.eas.projectId to app.json
npm run build:ios                # production build; signing credentials are managed by EAS
npm run submit:ios               # uploads the latest build to App Store Connect / TestFlight
```

- [`eas.json`](mobile/eas.json) sets `EXPO_PUBLIC_API_URL` for builds and lets EAS increase the build number (`appVersionSource: remote`).
- [`app.json`](mobile/app.json): iPhone only (`supportsTablet: false`), no export compliance question (`usesNonExemptEncryption: false`), specific permission texts, a privacy manifest, and no microphone permission. The icon and splash sources are SVGs in [`mobile/assets/source`](mobile/assets/source).
- The map uses each platform's default provider: Apple Maps on iOS (no API key) and Google Maps on Android. An Android release build needs a Google Maps API key in `android.config.googleMaps.apiKey`.

### App Store review checklist

| Guideline | Where it is handled |
| --- | --- |
| 5.1.1(v) Account deletion | Profile → Delete account, `DELETE /api/users/profile` |
| 1.2 User-generated content | Report and block from the ••• menu and the link at the bottom of someone's place, block from someone's profile and when declining a follow request, a report link on every shared map page, Terms of Use with a zero-tolerance clause accepted at sign-up, contact email on `/support` |
| 5.1.1(i) Privacy policy | `/privacy` (English and Turkish), linked at sign-up and in Profile |
| 5.1.2(i) Third-party AI | Consent dialog before the first AI summary, switch in Profile |
| 5.1.1(ii) Permissions | Purpose strings in `app.json`; the photo library uses the system picker without a permission prompt |
| 5.1.1 / 5.1.5 Location | Asked only when the user taps something that needs it, explained first, "while using" only; the map and adding places work without it; it is never shown to other people |
| 4.0 Design | Built on iOS conventions: native navigation and sheets, safe areas, Dynamic Type with limits only on fixed chrome, VoiceOver labels |
| 2.1 App completeness | Demo account with follows, a follow request to answer and places (`scripts/seed-demo.mjs`) |

## Security notes

To report a security problem, see [SECURITY.md](SECURITY.md).

- Passwords are hashed with bcrypt and never returned by the API
- `JWT_SECRET` is required; the server refuses to sign tokens without it
- The app keeps the sign-in token in the iOS Keychain (the Android Keystore) with `expo-secure-store`; a token saved by an older version in AsyncStorage is moved there on first launch
- Every place endpoint checks ownership or an approved follow before returning data
- Request bodies are validated with Zod; unexpected server errors return a generic message instead of internal details
- Uploaded photos are checked by their first bytes, so only real JPEG, PNG, WEBP and HEIC images are stored, and are served with the type their bytes show. They get random file names and are limited to 5 MB; deleting a place or an account deletes its photo files too
- A profile picture can only be a photo uploaded to `/api/users/profile/photo`. The API ignores a link, which could point anywhere and tell another site who opened a profile
- Deleting an account asks for the password again
- Server logs are JSON lines ([`lib/log.ts`](backend/src/lib/log.ts)) with email addresses masked: unexpected errors, failed AI requests, locked sign-ins, account deletions and new reports
- The backend's production dependencies pass `npm audit`. Dependabot proposes backend and GitHub Actions updates monthly; the app's packages move with each Expo SDK

## Possible next steps

- Private Blob storage with short-lived signed URLs, so a photo link can't be shared beyond your followers
- Refresh tokens instead of a single 7-day token
- Rate limiting on registration, like the one on sign-in
- Dark mode (the color tokens are in one place, so a dark palette can be added there)
- PostGIS for distance queries once the data grows
- Push notifications for follow requests
