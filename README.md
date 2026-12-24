# SeenIt

SeenIt helps you choose a movie or series, resume a watch and plan the next one. It runs on web, iOS and Android using Expo Router and Expo UI.

## Try the app

From the repository root, use Bun to install the workspace and launch Expo.

```sh
bun install --frozen-lockfile
bun run web --port 8087
```

Open [SeenIt](http://localhost:8087/). Without an API URL, SeenIt uses live Cinemeta browsing and search, a small bundled catalogue for offline fallback, and a demo profile. Search terms and requested title IDs go directly to Cinemeta. Search by title or IMDb ID. Catalogue coverage, artwork and episode dates depend on the provider. Language filters require confirmed metadata. To train your own recommendations, open [Preferences](http://localhost:8087/preferences) and choose **Start fresh** under **Demo profile**. This also clears your local library and plans.

The app has three tabs. **Tonight** (`/`) opens on one title: a plan for today, then whatever you watched last, then your queue and recommendations. Tap **Watched it** or **Start watching**, or **Something else** to see the next option. **Find** (`/find`) covers search, filters and new releases. **Mine** (`/mine`) holds your week, queue and release dates under **Plan**, and everything you track under **Library**. The earlier `/discover`, `/queue`, `/calendar` and `/library` addresses redirect.

Open a film or series and tap **Watching** to add it to your titles in progress. Mark a film or episode watched in one tap and use **Undo** to correct a mistake. For a series, choose the last episode you finished from the inline episode guide. Select **Show spoilers** to reveal later episodes or **More** to mark all aired episodes watched. SeenIt tracks these actions locally. Streaming accounts do not share playback history with the app.

Each title has its own route under `/title/[id]`. Title themes use the artwork with a genre or franchise colour as fallback. You can disable themes in Preferences. With no streaming credentials, a regional JustWatch search link replaces provider listings. Connect the API for subscription filtering, TMDB franchise collections and cast search across filmographies.

Cast portraits use TMDB when available. For missing portraits, opening a title sends the relevant cast names in one request to English Wikipedia. Matches use freely licensed Wikimedia images with attribution under **Photo credits**. Unmatched names and unavailable images show initials.

Tap a cast member for their own profile, biography, favourite setting and filmography. TMDB profiles use the person ID from the cast. When unavailable, the client looks up the actor by name on English Wikipedia and asks Wikidata for acting and voice credits using the matched item ID. Coverage varies. The app merges these results with known local titles and opens individual credits using the usual title routes.

Card artwork and portraits animate into their destination screens and back. The app skips shared motion for reduced motion, missing artwork and direct links. Returning after scrolling away from the header or removing the source card skips the reverse animation.

SeenIt uses [Manrope Variable](https://github.com/google/fonts/tree/main/ofl/manrope) for headings (700) and movie and series titles (800). The wordmark, body and controls use [Allo Variable](https://github.com/joshpuckett/allo/releases/tag/v1.2.5) with Friendly rounding and optical sizing. Both fonts are bundled locally under the [Manrope](apps/client/assets/fonts/Manrope-OFL.txt) and [Allo](apps/client/assets/fonts/OFL.txt) licenses.

## Install the web app

Run the production build and preview from the repository root.

```sh
bun run build:web
bun run preview:web
```

Open [SeenIt on localhost](http://localhost:8091/) in your browser. Look in **Preferences** for **Install SeenIt** or **How to install SeenIt**. On iPhone or iPad, open Safari’s Share menu, choose **Add to Home Screen**, enable **Open as Web App** if shown and tap **Add**. On Mac, Safari offers **File → Add to Dock**. Chromium browsers can also offer installation in the address bar or browser menu.

The preview uses its own origin. It has a separate library from the development server on port 8087. After the service worker finishes its first download, the app can reopen offline with local watch history, plans and bundled titles. Live search, streaming listings, account sync and uncached artwork need a connection. Close all SeenIt windows and reopen to use a downloaded update. The development server skips worker registration to keep hot reload working.

For deployment, serve the contents of `apps/client/dist` at the root of an HTTPS origin. Serve the files directly, including `/sw.js`, `/manifest.webmanifest` and `/icons/`. Rewrite navigation requests like `/title/…` and `/actor/…` to `/index.html`. Allow revalidation of `/sw.js`, `/install.js`, the manifest and HTML. The build scripts generate a versioned service worker after Expo exports the web bundles. A plain Expo export skips that step.

## Deploy the web app

[SeenIt](https://seenit.folo.ing) runs on Cloudflare Workers Static Assets. With Wrangler 4 installed and signed in to the account that manages `folo.ing`, run `bun run deploy:web` from the repository root. This rebuilds the PWA and publishes only `apps/client/dist` to the `seenit-web` Worker. The custom domain and direct navigation to Expo Router screens are configured in `apps/client/wrangler.jsonc`.

The web deployment works independently of the API. Leave `EXPO_PUBLIC_API_URL` unset for live Cinemeta search and local tracking, or set it to a public HTTPS API before building.

## Connect the API

The Bun and Hono API supports optional account backups, a live catalogue and release monitoring. Start the local PostgreSQL 18 database with Docker and apply the Reylo migrations.

```sh
docker compose up -d --wait db
bun run db:migrate
cp -n apps/api/.env.example apps/api/.env
cp -n apps/client/.env.example apps/client/.env
```

In `apps/api/.env`, set `BETTER_AUTH_SECRET` to a random secret, for example the output of `openssl rand -hex 32`. Set `TMDB_TOKEN` to a TMDB API read access token for live titles and regional JustWatch listings. Keep secrets in the API environment. The client reads `EXPO_PUBLIC_API_URL`, which defaults to the local API in the example file.

Run `bun run api` and `bun run worker` in separate terminals and restart Expo. [API health](http://localhost:3400/health) reports whether a catalogue token is configured. Sign in and save the profile after changing followed titles. Backups and restores are manual.

## Native apps and reminders

From `apps/client`, run `bun run expo run:ios` with Xcode or `bun run expo run:android` with the Android SDK. For a physical device, use an API URL reachable from the device. Use a native build for the **Up Next** and **This Week** widgets.

Scheduled watch reminders use device time. Web reminders require notification permission and a running tab or web app window. The worker checks saved follows every six hours. It uses a reference city per region for premiere dates, including Kolkata for India and New York for the US. A premiere date alone does not confirm availability on a streaming service.

For remote alerts, configure Expo push credentials and `EXPO_PUBLIC_EAS_PROJECT_ID`, then set `ENABLE_PUSH=true` for the API and worker. Set `EXPO_ACCESS_TOKEN` if your project requires it. Enable release alerts in the signed-in native app.

## Verify changes

- `bun run verify` checks types, Oxlint, Oxfmt, unit tests and a Pulumi preview using mocked AWS resources.
- `bun run test:integration` uses the migrated local database and simulated push delivery. It creates and removes a temporary account.
- From `apps/client`, run `bun run export:all` to export the PWA, Android and iOS bundles.

The [Pulumi example](infra/Pulumi.example.yaml) targets ARM64 EC2 in Singapore and a private RDS database. [Host Compose](compose.host.yaml) defines the API, worker and reverse proxy. Local verification does not provision cloud resources.
