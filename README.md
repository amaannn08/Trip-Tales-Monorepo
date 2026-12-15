# Trip Tales

A feature-first Next.js travel community app. Browse trip experiences at /, search at /explore and sign in with Supabase Auth to publish a story at /posts/new. Use /my-posts to manage drafts and published stories.

## Run locally

Use Node 24, pnpm 11.25.0 and a running Docker daemon. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm supabase:start
pnpm setup:local
pnpm dev
```

Open http://localhost:3000/login and enter a test email address. Find the six-digit code in Mailpit at http://127.0.0.1:54324 and enter it within ten minutes. Use the same address again after signing out to test returning login. Local mail stays on your machine. Google is optional.

The CLI starts PostgreSQL, Auth, the API gateway, Storage, REST and Mailpit. It can download additional images for schema initialization. Allow space for Docker. Use `pnpm exec supabase stop` before changing templates or config and start again. For a port conflict, check `pnpm exec supabase status` and other Docker projects. Local API and database ports are 54321 and 54322.

The setup command adds missing entries to apps/web/.env.local. Compare existing values against local CLI status if you previously used another project. Keep keys private. On a read-only home directory point SUPABASE_HOME, XDG_DATA_HOME and XDG_CACHE_HOME to writable private locations.

## Posts and search

Existing local installations should stop the old stack with `pnpm exec supabase stop`, run `pnpm supabase:start`, then `pnpm exec supabase migration up --local` and `pnpm setup:local`. This enables Storage and adds the server-only key. Fresh installs apply the migrations on startup. The private post-media bucket is created by migration. Keep SUPABASE_SERVICE_ROLE_KEY on the server. It must belong to the same project as the public settings.

Public API reads use GET /api/posts, /api/posts/{id} and /api/search. Search takes q, destination, origin, tag, month (1–12), duration (days), travelGroup, minBudget, maxBudget, currency, rating, sort, limit and cursor. Results contain items, nextCursor and searchMode. Use double quotes for required phrases. Budget filtering and sorting default to INR. Supply a currency for other markets. Authenticated requests use session cookies. POST /api/posts creates a draft. Include the latest content_version in PATCH, DELETE and publish or unpublish requests. Reload on conflict. Photo updates take effect immediately. Signed read URLs expire after 30 minutes.

### Optional multilingual search

Postgres exact, full-text and typo matching work on their own. To run multilingual E5 locally, use a second terminal with npm and tar available.

```sh
pnpm -C apps/embeddings exec node prepare.mjs
pnpm -C apps/embeddings start
```

Preparation downloads the quantized Xenova multilingual-e5-small assets from the pinned dsh-plugin-discover-model 0.1.0 npm archive. It checks SHA-256 digests and uses only the tokenizer, configuration and ONNX files. Model files are ignored by git. The server binds to loopback port 8090. Set EMBEDDING_URL=http://127.0.0.1:8090 in apps/web/.env.local and restart Next.js. Set the same EMBEDDING_TOKEN on both services if enabling token authentication. A production endpoint needs private or authenticated HTTPS access and enough memory for ONNX inference. Use a reverse proxy in front of the loopback process.

The application queues published content transactionally and attempts indexing after writes. For backlogs and cleanup, configure a random server-only CRON_SECRET in Vercel. vercel.json schedules GET /api/jobs daily. A scheduler can also POST there with the same Bearer secret. Each run processes up to ten pending jobs within its time budget. Monitor embedding_jobs for attempts reaching five. After resolving the failure reset attempts to zero and available_at to now() for the affected rows. A model change requires a new model identifier and reindexing. Keep the same E5 version for query and document vectors.

Run `node apps/embeddings/evaluate.mjs` against the local Docker database and local model service. Its 50 synthetic posts and 30 paraphrase queries measure Recall@5 and nDCG@10 in a rolled-back transaction. It fails below 80% overall Recall@5. The queries target semantic matching, so evaluate keyword behavior separately with the browser tests.

## Checks

Stop the dev server first. Use local Supabase only for e2e. The browser suite starts the production build on port 3000.

```sh
pnpm lint
pnpm typecheck
pnpm test
docker exec -i supabase_db_trip-tales psql -X -U postgres -v ON_ERROR_STOP=1 < supabase/tests/posts.sql
pnpm build
pnpm -C apps/web exec playwright install chromium
pnpm e2e
```

Set CHROMIUM_PATH to use an installed Chromium binary. Run the local setup before building for browser tests.

## Hosted configuration

Apply the migrations to the intended hosted project using the Supabase CLI after reviewing the target and `supabase db push --dry-run`. Refresh database types with `pnpm exec supabase gen types typescript --local --schema public` after schema changes.

1. Create separate Supabase projects for production and trusted previews. Use a stable HTTPS origin per environment. On Vercel select apps/web as the Next.js project root with workspace access. Set the variables in apps/web/.env.example for each environment using its Supabase URL, publishable key and app origin. Redeploy after changes. Keep production credentials away from pull requests.
2. In Supabase set Site URL to the app origin. Allow its exact /auth/callback URL. Enable email signup and confirmations. Set OTP length to 6, lifetime to 600 seconds and resend interval to 60 seconds. Copy supabase/templates/confirmation.html into Confirm signup and magic-link.html into Magic link or OTP. Set both subjects to “Your Trip Tales code”.
3. For external delivery verify your sending domain and DNS records in Resend. Enable custom SMTP in Supabase with smtp.resend.com, port 587, STARTTLS, username resend, the API key as password and Trip Tales as sender at login on your verified domain. Review hourly project limits and daily provider quotas. The default sender is for team testing.
4. Configure Google OAuth consent for identity, email and profile. Create a web client with the exact Supabase provider callback from its dashboard (https://PROJECT.supabase.co/auth/v1/callback). Store the client ID and secret in Supabase. Enable Google there and set NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true on Vercel. Use approved test users before publishing the consent screen.
5. Test cancellation and successful OAuth, external OTP delivery, expired codes, sign-out, reload and mobile layout. Test both sign-in orders with fresh verified emails and check for a single Supabase UUID per address. Investigate failures in Supabase Auth logs, Resend delivery events and Vercel logs. Keep codes, tokens and email addresses out of application logs.

See CONTRIBUTING.md for pull requests. Mountain photograph from [Start Bootstrap Grayscale](https://github.com/StartBootstrap/startbootstrap-grayscale/blob/master/dist/assets/img/bg-masthead.jpg).

### Docker proxy troubleshooting

If Auth logs show HTTP 400 for email templates, include supabase_kong_trip-tales, supabase_auth_trip-tales, supabase_storage_trip-tales, supabase_rest_trip-tales and supabase_inbucket_trip-tales in Docker's client proxy noProxy list alongside localhost and 127.0.0.1. Recreate the local containers with the updated Docker configuration. Ensure the template HTML files are readable inside Kong.

Some cloud Docker environments proxy the Auth container's own loopback wget health check. If Docker reports 403 for that check, run `pnpm supabase:start --ignore-health-check` and verify the API and mail flow independently with the browser tests. A running container alone cannot confirm email delivery.

## Community and trip planning

For an existing local installation run `pnpm exec supabase migration up --local` before starting Next.js. Back up a hosted database and test migrations in staging before deploying the matching web build. Configure ADMIN_USER_IDS with comma-separated Supabase user UUIDs for site moderation. Keep privileged keys on the server.

- Visit /settings to edit a profile, /communities to join or create groups and /saved to revisit bookmarks. Test reports and moderation with separate accounts.
- Use /plan to create an estimated itinerary. Invite collaborators by username. Anyone with a public share link can read that plan until revocation. Verify dates, transfer times and estimates independently before booking.
- Use /ask for trip questions. For generation, install Ollama on the web server's machine, run `ollama pull qwen3:4b` and ensure Ollama is serving on port 11434. Test with the model offline to see retrieval fallback. E5 remains the search encoder. See [training guide](ml/README.md).
- On Vercel, localhost cannot reach a laptop. Use a secured reachable inference gateway or leave generation unavailable. Never expose an unauthenticated Ollama port. Enabling hosted fallback sends prompt context including history and tool results to that provider. Before enabling, review privacy terms, disclose processing to users and set spend limits. Configure all AI_FALLBACK_* fields with an OpenAI-compatible base URL including /v1.
- Weather and location lookups use Open-Meteo. Configure OSRM_URL for routing. Check service terms and quotas before public use.

### Optional comparison providers

Without credentials /travel links out to MakeMyTrip, IRCTC and redBus. Those links open provider sites and do not imply inventory access. For live comparisons supply your own authorized HTTPS adapter in the server environment, for example

```json
[{"endpoint":"https://partner.example/search","token":"replace-me","categories":["hotels","flights","trains","buses"],"hosts":["book.example"]}]
```

Set TRAVEL_PROVIDERS to the JSON array. Each matching adapter receives a bearer-authenticated POST with category, origin, destination, start, end, people, rooms and currency. Dates use YYYY-MM-DD. Return up to 100 offers matching [the contract](apps/web/src/features/travel/contracts.ts) with amounts in minor units and explicit price scope. Only allow approved booking hostnames. Test expiry, partial outages and taxes before launch. Payment and final price confirmation happen at the provider.

### Expo client

Copy apps/mobile/.env.example to apps/mobile/.env.local and set the web and Supabase origins accessible from your device plus the publishable key. Use HTTPS outside local development. Run `pnpm -C apps/mobile start` and `pnpm -C apps/mobile typecheck`. On physical devices localhost points to the phone. Test email login, camera permissions, drafts across restarts and cached plans in airplane mode before distributing builds.

## Destination knowledge pilot

Apply the destination knowledge migration before deploying code that uses it. It seeds sourced notes for Darjeeling, Goa and Meghalaya in a separate catalog. The other requested destinations have names and aliases ready for future notes. The assistant retrieves this evidence alongside Trip Tales posts and links to each publisher. The graph starts with evidence-backed parent and stop relationships. Add a `route_to` relationship only when its source supports that connection.

Keyword retrieval works without inference hosting. For hybrid retrieval, point the web app and the indexing script at the same E5 service and run `node --env-file=apps/web/.env.local scripts/index-destination-knowledge.mjs` against the intended Supabase environment. The script indexes up to 100 pending notes per run. Editing note content clears its old vector. Keep the service key in a private environment file. A model version change requires clearing and rebuilding all knowledge vectors.

To extend the pilot, add reviewed summaries through a Supabase migration. Give each source a stable ID, a canonical HTTPS URL, a publisher, dates and a source type. Attach every note to one source and place. A single source may support several notes. Delete a source to remove its notes and vectors from future retrieval. Previously generated chat answers can still reference that source. The Reddit follow-up migration adds reviewed, anecdotal traveller reports for Darjeeling, Goa and Meghalaya. Reported prices are historical.

## Reddit travel stories

Reviewed Reddit reports can be published as Stories. They appear on the home feed, Explore and post pages with links to the original thread and each included reply. A dedicated Trip Tales editorial profile owns the posts.

Start local Supabase and apply the migrations before importing. The manifest ships with original summaries of reviewed sources. Run a dry run first, then publish to the local database.

```sh
pnpm exec supabase migration up --local
node scripts/reddit-stories/import.mjs scripts/reddit-stories/reviewed.json
node --env-file=apps/web/.env.local scripts/reddit-stories/import.mjs scripts/reddit-stories/reviewed.json --apply
```

Use `--only "Spiti"` or `--limit 3` to publish a smaller batch. Reruns reuse each thread's post. The importer accepts a local Supabase URL with a server-side service role key.

To review new threads, provide `TINYFISH_API_KEY` through the environment. The collector accepts repeated `--query` or `--url` arguments. Its raw output contains public source text and belongs outside the repository. It reuses cached reads for 24 hours unless `--refresh` is passed.

```sh
node scripts/reddit-stories/collect.mjs --query "Spiti Kaza firsthand trip report" --limit 8 --out /tmp/trip-tales-reddit
```

Read the fetched posts and replies before adding original summaries to the manifest. Keep stable thread and reply links, dates when available, and historical cost context. Omit contact details, handles and copied images. To refresh, collect the thread again with `--url` and `--refresh`, review the updated manifest and reapply it. If a reply is confirmed removed, take it out of the reviewed story before applying the update. A temporary fetch error leaves the published story available.

For a confirmed thread removal, run the importer with `--withdraw THREAD_ID --apply` instead of a manifest. Repeat `--withdraw` for a batch. Withdrawal removes the story from Home, Explore and public detail pages. To restore an eligible story after rechecking the source, add `--restore --apply` to the reviewed manifest command. The restore path honors moderation removals. Before a hosted rollout, confirm permission for the intended publication and test source removal on staging.
