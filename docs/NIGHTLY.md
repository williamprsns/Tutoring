# Overnight rules for the tutoring site

Read this before any unattended (overnight) session on this repo. William set these permissions on 11 Dec 2026 (00:00 UK).

## What an overnight session may do

1. Publish to tutor.williamparsons.me, but only a batch that has passed all of these first:
   1. `pnpm --filter ./artifacts/william-parsons-tutoring run typecheck` and the production build.
   2. Playwright checks of every screen the batch touched (stubbed Supabase, phone 390px and desktop 1440px), with no page errors.
   3. A check on the live site in the browser pane after publishing (signed in as the tutor; pupil screens through "View as ZiChen", which saves nothing).
   If the live check finds a problem the batch caused, roll back: revert the commit on main, push, sync Replit and publish again.
2. Push to `main` (Replit pulls main). Commit in small, tested batches with clear messages.
3. Sync Replit with a "SYNC ONLY" prompt in **free** mode (merge `origin/main`, never reset or rebase; abort on any conflict). Never switch Replit to power mode; if free runs out, wait for it to reset.
4. Make **additive** database changes on the live Supabase project `vhnbnayygcvmwdxijgik` (tutoring): new tables, new columns, new policies, new rows of practice work or topic tags. Every new table gets RLS with explicit policies, and every migration is saved in `supabase/migrations/`.

## What it must never do

1. Delete or rewrite ZiChen's data (answers, attempts, notes, ratings, lessons), drop tables or columns, or loosen any RLS policy.
2. Send email or messages to anyone except William (studio@williamparsons.me). Lesson emails to Jing stay switched to studio@.
3. Change lesson dates or times, book or cancel lessons, or change passwords or accounts.
4. Spend money, approve a permission prompt, or type a password.
5. Create, change or delete scheduled tasks.

Anything outside these permissions is done up to that point and logged as "held" for William.
