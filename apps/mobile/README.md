# Trip Tales Android App (`apps/mobile`)

Dark-theme Expo Router Android client for Trip Tales, backed directly by the Next.js API (`EXPO_PUBLIC_WEB_URL/api/v1/*`) and Supabase Email OTP authentication.

## Features
- **Feed (`(tabs)/index.tsx`)**: Dark Instagram × Reddit-inspired travel stories feed with destination filter chips (`All`, `Sikkim`, `Meghalaya`, `Goa`, `Ladakh`, `Darjeeling`, `Arunachal`, `Spiti`), `From Reddit` badges, pull-to-refresh, and SQLite offline caching.
- **Explore (`(tabs)/explore.tsx`)**: Indian destination hubs grid (`/api/v1/hubs`) with ILP/PAP permit badges, nearest airports & railway stations, and average daily INR budgets.
- **Ask AI (`(tabs)/chat.tsx`)**: Hinglish & English trip planner with starter prompt chips, conversation switcher, and rich inline cards (`permit_alert`, `flights`, `trains`, `agent_packages`, `itinerary_action`).
- **Packages (`(tabs)/packages.tsx`)**: Verified travel partner packages with destination/budget filters and 1-tap quote inquiries.
- **Trips (`(tabs)/trips.tsx`)**: Offline-first saved itineraries stored in local SQLite (`trips.db`) for zero-signal travel in Sikkim, Spiti, and Ladakh.
- **Profile (`(tabs)/profile.tsx`)**: Passwordless Supabase Email OTP login, story composer with camera/gallery photo upload, and package inquiry tracker.

---

## GitHub Secrets Setup (3 Steps for APK Builds + Instant OTA Updates)

Open your GitHub repository → **Settings → Secrets and variables → Actions → New repository secret** and add these secrets:

### 1. Backend & Auth Environment Secrets (Required for APK & OTA)
- `EXPO_PUBLIC_WEB_URL` — Your deployed Next.js web URL (e.g. `https://triptales.in`, no trailing slash).
- `EXPO_PUBLIC_SUPABASE_URL` — Your Supabase project URL (`https://<ref>.supabase.co`).
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Your Supabase publishable/anon key (`sb_publishable_...`).

### 2. Expo OTA Secret (Required for Instant JS/UI Updates without Rebuilding APK)
- `EXPO_TOKEN` — Create an access token at [expo.dev/settings/access-tokens](https://expo.dev/settings/access-tokens).
- `EXPO_PROJECT_ID` *(optional until EAS project is linked)* — Your EAS project UUID from `eas init`.

### 3. Optional Release Signing Secrets (Omit to build an installable Debug APK immediately)
- `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` — When omitted, `.github/workflows/android-build.yml` builds an installable debug APK automatically.

Once secrets are saved:
- **Download APK**: Run **Actions → Android APK Build → Run workflow** (or push a native change to `app.json` / `package.json`, or tag `v*`). Download `trip-tales-android-apk` from the workflow artifacts.
- **Push JS/UI Updates Instantly**: Any push to `main` touching `apps/mobile/**` automatically triggers **Android OTA Update** (`eas-cli update --branch preview --auto`), updating installed APKs over the air on next launch!
