# [Project name]

_Replace the heading above with the project's name, and this line with one sentence describing what this app does for users._

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

## Resources section (Dec 2026)

- The site has two sides: Profile (`/`, the original page in `App.tsx`) and Resources (`/resources`, `/resources/:level`).
- All resource content lives in `artifacts/william-parsons-tutoring/src/data/resources.ts` (levels → subjects → core resources + topics).
- Games from lessons live in `src/data/games.ts`. Add one entry per game; it appears on its level page under its subject.
- Pages: `src/pages/ResourcesPages.tsx`. Styles: the "Resources pages" block at the end of `src/index.css`.
- Code is written in GitHub (williamprsns/Tutoring); Replit pulls for previews and publishing.

## Tutoring portal (Dec 2026)

- `/portal` (live at tutor.williamparsons.me/portal) is the signed-in side: tutor console (`/portal/tutor`) and each pupil's dashboard (`/portal`). Code in `artifacts/william-parsons-tutoring/src/portal/`, lazy-loaded so the public pages stay light.
- Backend: its own Supabase project `tutoring` (ref vhnbnayygcvmwdxijgik, eu-west-2). Schema and RLS in `supabase/migrations/`, Edge Functions in `supabase/functions/` (admin-users, lesson-notify, lesson-reminders). The public anon key is in `src/portal/supabase.ts`; override with `VITE_TUTORING_SUPABASE_URL` / `VITE_TUTORING_SUPABASE_ANON_KEY` if needed. No Replit secrets are required.
- Pupils sign in with a username (stored as `<username>@students.tutor.williamparsons.me`); only the tutor creates accounts. The tutor signs in with studio@williamparsons.me and gets a one-time code by email at `/portal/password`.
- Lesson emails (booked, moved, cancelled, and a reminder 24 hours before by pg_cron) go to each pupil's "Lesson emails go to" address, studio@williamparsons.me by default, with an .ics invite and a Google Calendar link. Sent through Resend from tutoring@williamparsons.me; the key lives in `private.app_secrets`, never in git.
- Answers to tests live in `assignment_keys` (tutor only) and are marked by the `submit_attempt` function, so pupils can't see them.
- Games made in lessons still go in `src/data/games.ts`, so they appear on the public Resources pages; the portal's "Set work → Game" picks from the same list.

## Live lessons (Dec 2026)

- The pupil never joins or starts anything: `LiveStage` (LivePupil.tsx) sits at the top of his dashboard and appears when William starts a lesson. `LiveFollow.tsx` brings him back from other portal pages when something new is put up.
- `live_sessions.stage` says what's on his screen: `ready`, `question`, `choice` (he taps one of two, through `live_choose()`), or `game`. `explain` shows "Your turn to teach".
- A lesson plan lives on its questions: `loop` (round), `pair` (two neighbours = he picks one) and `then_game`. `nextStep()` in live.ts turns that into the console's Next button. Lesson 4 is the pattern to copy: easy win, one new idea, a pick of two, a game.
- Test both screens without Supabase: `tests/live/` (a stand-in server on 5400 plus a two-browser Playwright run; it needs a lesson fixture exported to JSON).
