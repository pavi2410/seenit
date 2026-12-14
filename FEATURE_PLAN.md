# SeenIt

Feature proposal for discussion · English interface · Android, iOS and web · Latest stable Expo UI Universal

**Help me pick something I'll love that I can watch tonight.** Keep track of where I left off and tell me when my shows return.

## Home

Keep **For You** and **Continue Watching** together at the top. Show one compact personalized pick with two alternatives a swipe or click away. Keep the first Continue Watching titles visible on opening Home, before plans, the queue and release collections. On wide screens, place the two sections side by side. Keep the wider catalogue in Discover.

Give each pick a spoiler-free reason, runtime, original language, format and a local viewing option. Let the user queue it, see a trailer or ask for another pick. Keep titles already in progress out of new recommendations.

### Continue Watching

- Show a horizontal row of unfinished movies, partially watched episodes and the next released episode of each active series. Order by recent progress and flag new episodes. Include a **See all** action.
- Each entry shows title, spoiler-safe artwork, service when known, and the saved position or next season and episode number. Show a progress bar and remaining runtime only when known. Let someone open viewing options, update progress, mark watched or pause tracking.
- Start tracking via **Started watching** or **Watched through…**. Allow an optional time bookmark. Base progress on user updates or verified integrations. Opening a provider alone says nothing about how far someone watched.
- Finishing an episode advances the same entry. Caught-up shows leave the row and return when the next episode is available locally. Finished movies, paused and dropped titles stay out. Preserve history and allow undo.
- With no progress, offer a small **Already watching something?** shortcut to add a title and pick up mid-season. Avoid an empty row.

### Ask less, learn more

1. Use one skippable taste screen with multi-select genres, languages and **Movies / Series / Both**. Reuse those choices everywhere. Start recommending immediately, even if the user skips setup. Use selected services and region when available.
2. Put **Seen it?** on suggestions. A tap records a watched movie and replaces the suggestion. For a series, offer **Caught up** or **Watched through…** so partial progress lands in Continue Watching. Make ratings and favourites optional. Skip follow-up questionnaires.
3. Learn from patterns over time. Prioritize explicit likes, dislikes and preferences. Use repeated saves, queue additions and completed titles as weaker clues about genre, tone, language and format. For example, repeatedly saving Hindi and English mysteries can surface a global mystery if language preferences allow it.
4. Keep watch status separate from enjoyment. A single completion, skipped suggestion, provider visit or abandoned series never decides someone's taste. Let users change preferences, undo feedback, exclude history entries and reset personalization.

### Discover more from an actor

- Learn from recent choices across distinct films and series with a shared actor, even across genres. Give more weight to leading and recurring roles than cameos. Count a run of episodes as one series when inferring interest in its cast.
- When a pattern emerges, show a dismissible **More with [actor]** row below Continue Watching. Explain the connection using titles the viewer picked. Prioritize unseen work on their services and keep other actors in For You.
- Let recent interest fade as viewing habits change. Repeated choices over time or an explicit favourite carry more weight. Never ask for favourite actors during setup.
- Tap a cast member to browse their filmography, filter to **Unseen** and **My services**, and queue several titles. Offer **More with this actor** for an immediate binge and **Favourite** for a lasting preference.

### Pick for this evening

- Offer quick, temporary controls for time, mood, movie or series, language and willingness to read subtitles. For a series, distinguish episode runtime from total commitment.
- Start with confirmed local options on selected services. Respect explicit filters, remove watched and dismissed titles, and keep unreleased titles in a separate **Coming soon for you** section. If nothing fits, explain which constraint could be relaxed and let the user choose.
- Rank by explicit favourites and dislikes, then by cast, shared themes, tone, pacing, genres and creators where metadata supports them. Use saves as a weaker signal. Seeing a title doesn't imply liking it.
- Aim for a close match, a different take on the same appeal, and a discovery from another industry or language when preferences allow. Avoid three near-identical titles. Show fewer if necessary.
- Give a concrete **Why this?** based on the user's actual choices. For example, someone who loved the elaborate deception in *Andhadhun* might enjoy *The Prestige*. Someone who chose its dark comedy might prefer *Monica, O My Darling*. These examples illustrate taste, subject to local availability.
- **More like this** steers the next picks. **Not tonight** skips for this session. **Not for me** hides the title. Offer these actions without interrupting browsing for an explanation.

### Measure whether it helps

During usability tests, check whether a person can find something they want to watch within a minute. Track how often the first three choices contain a winner, how often suggestions repeat, and whether viewers liked what they eventually watched. A provider click alone is insufficient evidence.

## India, US and global discovery

| Preference | What it changes |
| --- | --- |
| Home country | Prioritize testing India and the US. Offer other supported countries. Use one actual country for streaming availability and alerts. |
| Discovery | Choose a mix of Bollywood, Hollywood, Indian series, US series and wider global releases. Include independent selections for Tamil, Telugu, Malayalam and other cinema. Let users tune each independently. |
| Language | Use English for the interface. Allow original-language preferences, dubbed audio and subtitles separately. Only claim a specific audio or subtitle track when verified for that service. |

Global browsing keeps the user's local viewing options. Treat industry labels as curated collections. Country and language alone cannot reliably classify a film. Match on themes across industries so a favourite in one can lead to a discovery in another.

## A night with SeenIt

You have 45 minutes before dinner. SeenIt offers the next 38-minute episode of a show you follow, available on a service you already pay for. The film you saved is two hours long, so you move it to Friday at 8. After the episode, one tap on **Seen it** catches you up. The show leaves your active queue but stays followed. When the next season gets a date, it reappears in your calendar. When it reaches your service, you get a separate alert.

## How saving and tracking work

| Action | What SeenIt remembers |
| --- | --- |
| Save | Add a movie or series to the watchlist for later, even if it has no release date. |
| Queue | Put a movie or the next unwatched episode in a short, ordered list. Allow reorder, remove and undo. |
| Schedule | Reserve a local date and time for a queued item. Offer Tonight, Tomorrow, Weekend and a custom time. |
| Follow | Keep watching for release news and availability. Following survives a season finale. |
| Seen it | Record a movie or episode in history and clear its pending reminder. Advance a queued series to the next released, unwatched episode. Allow undo. |

These choices can overlap. Scheduling adds to the queue. Removing a plan leaves the title queued. Removing a title from the queue keeps its history and follow settings. Opening a streaming service never marks something watched.

## First release

### Set up once

- Suggest a home country or region and let people confirm or change it. Offer subscription selection when useful. Let people browse before choosing services.
- Keep the viewing region separate from language, country of production and device time zone. Preview another region without changing home alerts.
- Offer **My services only** in discovery. A search for an exact title still finds it and explains where it is available.

### Discover and decide

- Search movies, shows and people. Browse recently released titles, new arrivals on selected services, upcoming films, series premieres and returning seasons. Distinguish theatrical dates from streaming dates.
- Filter by movie or TV, language, country of origin, genre, runtime and provider. Offer a quick **Fits my time** choice using episode length for TV.
- Give each title a cinematic backdrop, poster, spoiler-free synopsis, year, runtime, genres, age rating where known, original language, cast and roles, director or creator, and trailers on demand.
- Show selected subscriptions first. Separate included, free with ads, rent and buy offers. Check availability for the selected season. Show when availability was last checked and distinguish missing data from a known release date.
- Offer **Notify me when included** on unavailable and rental-only titles. Link to the provider when a verified link exists, otherwise show viewing options.

### Keep track and make plans

- Below For You and Continue Watching, show the next plan and a short selection from the queue.
- Track each episode. Let someone pick **Watched through…** or mark a whole season in one step. Support paused, caught up, finished and dropped shows. Hide future episode titles, stills and plot details by default.
- In a weekly calendar, distinguish release events from personal watch plans. Show runtime and expected finish time where known. Warn about clashes and offer a different slot.
- A missed plan offers **Move to tonight**, **Choose time** or **Back to queue**. Never assume someone watched. If a planned release slips, flag the plan and offer to reschedule.

### Remind people at the right moment

| Trigger | Example | Default proposal |
| --- | --- | --- |
| Personal plan | “Movie night starts in 15 minutes.” | Ask when scheduling. Offer snooze and reschedule. |
| Return date announced | “Season 3 returns on 12 June.” | Once for followed shows when a date is confirmed. Send a correction if it moves. |
| Season or movie arrives | “Season 3 is now included on one of your services.” | Once when a matching local offer is confirmed. Name the service. |
| Weekly episode | “A new episode is out.” | Opt in per show. Group a full-season drop into one alert. |

- Let users choose quiet hours, a weekly summary, per-show muting and whether to show title names on the lock screen. Combine alerts that describe the same release.
- Ask for notification permission when the user first sets a reminder. Keep updates visible in the app if permission is off.
- Offer two home-screen widgets. **Up Next** shows the next episode or planned movie, runtime and service. **This Week** shows upcoming plans and returning shows. Tapping an entry opens the matching title or plan.

## Platform plan

Use the latest stable [Expo UI Universal](https://docs.expo.dev/versions/latest/sdk/ui/universal/) for shared Android, iOS and responsive web controls. SDK 58 is the current documentation baseline. Verify the stable version again at build time.

- Share taste preferences, recommendation logic, tracking and calendar behaviour across all platforms. Propose optional account sync so a pick saved on web can appear on the phone.
- Use [Expo Widgets](https://docs.expo.dev/versions/latest/sdk/widgets/) for iOS and Android home screens. Enable Android explicitly and test both in development builds. On web, show Up Next and This Week inside the app.
- Use [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) for mobile reminders and push. Plan a separate browser push integration where supported. Keep an in-app inbox everywhere. Schedule personal reminders locally on mobile and check for new release dates and provider changes on the server.

## Data to validate before committing to a provider

TMDB documents country-level viewing options for [movies](https://developer.themoviedb.org/reference/movie-watch-providers) and [individual TV seasons](https://developer.themoviedb.org/reference/tv-season-watch-providers) with JustWatch attribution. The listings do not include full provider deep links. Check [supported regions](https://developer.themoviedb.org/reference/watch-providers-available-regions) and sample local services before promising coverage.

Test a split-season catalogue, a rental that later becomes included, a weekly show, a delayed premiere and a film released in cinemas before streaming. A season listing alone cannot confirm a specific episode. Use a date-only label when release time is unknown. Verify how early dates are available and how quickly offers change before promising timely alerts.

## Explore the world · Feature proposal

Let viewers stay with a story after the credits. On marking an episode or film watched, offer a quiet **Explore the world** link alongside the next episode or movie. Keep it available on the title page and in Library after completion. Use the title's colours and artwork where available.

Start with three questions tied to what the viewer just finished. Let them save a question, follow a topic or browse further. For example, a Game of Thrones viewer could trace a house's alliances as of the last episode watched. A Harry Potter film viewer could explore a spell or choose to compare a scene with the books.

| Section | What belongs here |
| --- | --- |
| Lore | Character connections, places, timelines and rules of the story. Identify the relevant screen or book continuity. |
| Trivia | Production details, interviews, hidden clues and callbacks with sources. |
| Fan theories | A proposed explanation, evidence for and against it, and which questions remain open. |
| What if… | Clearly fictional alternate decisions, endings and viewer predictions. |
| News and rumours | Dated, sourced reports about adaptations, casting and spin-offs. Distinguish official announcements from unverified reports and update or retire debunked claims. Exclude personal gossip. |

Use recorded episode or film progress as the spoiler boundary. Apply it to questions, thumbnails, relationship diagrams and source previews as well as answers. Keep books, spin-offs and other adaptations behind separate opt-ins. When scope is uncertain, hide the item until the viewer opts in. Flag external links that could reveal more.

Pilot a small, curated set of source-linked questions for two franchises before expanding to interactive maps, open-ended Q&A or community submissions. Keep rumours out of release alerts and calendars.

## Later candidates

Recurring watch nights, shared queues with voting, calendar export, ratings and personal notes, watch-history imports, year-in-review, and leaving-soon alerts where reliable expiry dates exist.
