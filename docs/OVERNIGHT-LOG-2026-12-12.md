# Overnight log, Sat 12 Dec 2026 (tutoring portal)

Started 00:41 UTC. One line per change, with the reason. Plan and permissions: docs/NIGHTLY-2026-12-12.md.

Checks before each publish: typecheck, production build, Playwright with stubbed Supabase (phone 390px and desktop 1440px, no page errors, no sideways scroll), Supabase security advisors after database changes. Baseline advisors: 1 info + 10 warnings, all already there before tonight.

## 1. Insights charts and "My data"
1. Insights now opens with "Questions by area" (e.g. "46 Maths: 24 number · 14 fractions · 8 geometry"), so the raw counts come first, as asked.
2. Added five chart tiles under the raw table: Points and level, Medal cabinet, Accuracy by area, Speed and accuracy, On the rise. They're built from the answers he already gives (games, marked work, live lessons), so there's nothing new to keep up to date.
3. Each tile (and the counts tile) has "Send to ZiChen" / "Sent ✓ (take back)", the same pattern as Games, so it feels familiar.
4. New table insight_shares (William writes, ZiChen reads only his own rows; RLS with explicit policies; rollback in supabase/rollbacks). Additive only.
5. ZiChen's dashboard shows the tiles you send in a "My data" section under Next lesson and above To do, so the first thing he sees is still his next lesson. Nothing shows until you send something, so his dashboard stays simple.
6. Rules stated on the page: gold 90%+ over 10+ answers, silver 80%+ over 5+, bronze 60%+ over 3+; a level every 50 points; charts use topics with 3+ answers. The pupil wording is encouraging ("28 more points to level 3", "closest to the next medal").
