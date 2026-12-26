# Subwise

A subscription tracker for students: every subscription on one calendar, free-trial alerts, cost splitting with friends, and student-plan savings. It installs from the browser as a web app (PWA) and later ships to Google Play and the App Store from the same code.

The clickable prototype that this app follows is in `docs/prototype.html`.

## Run it

```bash
npm install
npm run dev        # local dev server
npm run build      # production build into dist/
npm run preview    # serve the production build (to test install and offline)
npm test           # unit tests for the subscription rules (src/lib)
```

## Build plan

Step 1 (this commit) sets up the project, the five tabs and installable offline support. The full plan is in the build guide shared in the project.

## Reminders with the app closed

The reminder server lives in `supabase/`. Setup steps are in [docs/push-setup.md](docs/push-setup.md). Without it, the app still shows reminders inside the app.
