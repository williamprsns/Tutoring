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

## 2. Visuals: PhET previews and interactive visuals
1. PhET previews: on the live site the Area Builder preview loads in Work › Visuals (checked in the browser pane at 01:00), so it was most likely seen before the PhET change was published. Made it sturdier anyway: the frame is now 16:10 (no squashed sims in narrow columns), there's an "Open it full screen in a new tab" link, and picking a visual scrolls its preview into view, because with 81 chips the preview could open out of sight.
2. Every number-based visual now has "✏️ Change the numbers". ZiChen can use it on his own screen during a live lesson (e.g. type the two angles of his triangle), and your live console mirrors what he typed ("He changed the numbers: …"). You can do the same from the console ("Change its numbers for this question"), which updates his screen. Why: one visual now serves every question with the same idea, instead of a fixed visual per question.
3. New visual kind "Triangle angles": draws the triangle to scale from two angles, with the third as "?" until you press Show working. Replaces the flat bar for triangle questions; the bar stays for totals.
4. The add-a-custom-visual form now uses the same number handling as the new editor, so the two can't drift apart.

## 3. PhET simulations on bank questions
1. Linked PhET sims as recommended visuals only where the sim shows the idea directly: Equality Explorer on the 11 equation questions, Area Builder on 7 area/perimeter questions, Area Model on 13², Build a Fraction on 4 simplifying questions, Ratio and Proportion on 7 ratio/proportion questions, Forces and Motion on 7 resultant-force/friction questions, Waves Intro on 5 pitch/loudness questions, and one each of the circuit kit, States of Matter and Gravity and Orbits. Left out sims with no matching question (Density, Under Pressure, Balancing Act, Energy Skate Park, Graphing Lines, Arithmetic, Geometric Optics).
2. Linked the new triangle visual to the 5 "two angles of a triangle" questions.
3. Backup first (backup.bank_question_visuals_202612120105); additive only; rollback in supabase/rollbacks. 50 new links (112 in total).
