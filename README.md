# SeenIt

SeenIt helps you choose a movie or series, resume a watch and plan the next one. It runs on web, iOS and Android using Expo Router and Expo UI.

## Try the app

From the repository root, use Bun to install the workspace and launch Expo.

```sh
bun install --frozen-lockfile
bun run web --port 8087
```

Open [SeenIt](http://localhost:8087/). Without an API URL, the app uses 87 sample titles from Cinemeta, remote artwork, a demo profile and illustrative streaming offers. To train your own recommendations, open Preferences and choose **Start fresh without demo history**. This also clears your local library and plans.

Try filtering Discover by Hindi, opening a title, selecting a cast member and queuing an unseen film. On Home, Continue Watching uses the progress you record in SeenIt. Streaming accounts do not share playback history with the app.

SeenIt uses [Manrope Variable](https://github.com/google/fonts/tree/main/ofl/manrope) for headings (700) and movie and series titles (800). The wordmark, body and controls use [Allo Variable](https://github.com/joshpuckett/allo/releases/tag/v1.2.5) with Friendly rounding and optical sizing. Both fonts are bundled locally under the [Manrope](apps/client/assets/fonts/Manrope-OFL.txt) and [Allo](apps/client/assets/fonts/OFL.txt) licenses.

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

Scheduled watch reminders use device time. Web reminders require notification permission and an open tab. The worker checks saved follows every six hours. It uses a reference city per region for premiere dates, including Kolkata for India and New York for the US. A premiere date alone does not confirm availability on a streaming service.

For remote alerts, configure Expo push credentials and `EXPO_PUBLIC_EAS_PROJECT_ID`, then set `ENABLE_PUSH=true` for the API and worker. Set `EXPO_ACCESS_TOKEN` if your project requires it. Enable release alerts in the signed-in native app.

## Verify changes

- `bun run verify` checks types, Oxlint, Oxfmt, unit tests and a Pulumi preview using mocked AWS resources.
- `bun run test:integration` uses the migrated local database and simulated push delivery. It creates and removes a temporary account.
- From `apps/client`, run `bun run expo export --platform all` to export web, Android and iOS bundles.

The [Pulumi example](infra/Pulumi.example.yaml) targets ARM64 EC2 in Singapore and a private RDS database. [Host Compose](compose.host.yaml) defines the API, worker and reverse proxy. Local verification does not provision cloud resources.
