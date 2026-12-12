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

## 4. Practice live lesson tests (live site, browser pane, View as ZiChen)
1. Every visual: a script opened all 82 in Work › Visuals on the live site; all render with no broken values (no NaN/undefined/empty). 29 offer "Change the numbers"; I then also made the "steps with arrows" cards editable (e.g. "4 kg × 10 N/kg = ? N"), since those are number questions too.
2. Practice run at 00:56 on Big check-up: showed "Tens first" on his screen, changed 48 to 56 from his side and the console showed "He changed the numbers: First number 56 · Second number 37"; showed PhET Equality Explorer on his screen (loads and plays); put Swim Splits on his screen; sent an answer (85) and it reached the console; ended; the summary showed "00:59:31 sent 85 ✅ after 2:38"; a note typed in the summary saved. Then removed its data (Work › Lessons done › Remove its data). The real 00:19 lesson was left alone.
3. Every PhET sim: all 19 addresses return the right simulation (checked from the tutoring site).
4. Every game: all 10 load in preview, start, run their timer and throw no errors.
5. Found while testing (fixed or queued for the polish step): practice runs numbered as lessons in Lessons done (fixed in step 9); the Start button says "Start live lesson" even with Practice run ticked; the console's library list is one long list of 82 with PhET mixed in.

## 5. Work tab: no more "Work set" list
1. Removed the "Work set" list at the bottom of the Work tab. Why: the lesson tiles (Plan) and Lessons done summaries already show the same work, so it was a second copy to scroll past. It also removes the list's hard "Delete" button, which deleted work and its results outright.
2. Each lesson summary already shows every answer with its time (21:57:55 sent 85 ✅ after 12s) under its question; it now also lists the questions that weren't reached, so the summary covers the whole set.

## 6. Teach retired; notes editable in the lesson summary
1. Took the Teach button off the lesson tiles; Live is the one way in. The /teach/ address still works for old links and now says it's been replaced.
2. The lesson summary is now editable: general notes, a note on every question (with a "Shared with him" tick) and the red/amber/green mark, each saving as you type (Saving… / Saved ✓). Why: after a lesson you can tidy notes in one place instead of reopening the live console. A real lesson's marks still count on the question notes, as in the console.

## 7. Topics move by themselves, with a manual override
1. Rule (shown on the Topics tab): Learning after his first answer; Secure at 80%+ over 10+ answers; Mastered at 90%+ over 20+ answers with 9 of his last 10 right. Answers from games, marked work and live lessons all count; removed practice runs don't. Why: you asked for tiles to move by themselves so the map stays true without ticking.
2. Tapping a status sets it by hand; the tile then says "(set by you)" and stays put until you press "Back to automatic". New column skills.status_manual (backup backup.skills_202612120115 first; all 43 tiles were "Not started", so none needed marking as manual).
3. Each open tile links to the question bank filtered to that topic ("7 questions on this topic in the question bank →"); /portal/tutor/questions?topic=maths.angles works as a link anywhere.

## 8. Profile autosave and a live header line
1. Profile now saves a moment after each change, with the same Saving… / Saved ✓ as the lesson form; the Save profile button is gone. Why: one less thing to remember, and it matches the lesson form. If the name or the lesson-email address is empty or not an email, it says "Not saved" and what to fix instead of saving something broken.
2. The line under his name (Year 5 · school · aiming for … · points) now updates straight after a profile change and refreshes every 15 seconds, so points he earns show up without reloading. It lists all his aims, not just the first.

## 9. Hard-coded text
Searched the portal for names, dates, counts and fixed wording. Most mentions of ZiChen, Jing and studio@ are code comments or are true defaults (lesson emails really do go to studio@ until switched). Fixed:
1. "Lessons done" tiles numbered practice runs as lessons ("Lesson 3" for a practice run). Now only real lessons are numbered; practice runs show their day.
2. Insights told him to "do the check-up first", which is one specific old assignment. Now: "A few games or a live lesson will fill this in."
3. The add-a-pupil form took the year as free text while Profile uses a Year 4 to 13 dropdown; now both use the dropdown, so the header line and filters always see "Year 5" written the same way.
4. The header line now lists every aim from Profile (it showed only the first) and says "1 point" rather than "1 points".

## 10. UI review and polish (small changes only)
Reviewed every tutor page at 390px and 1440px (pupils list, Plan, Insights, Topics, Work, Profile, live console, lesson summary, question bank). What already works: clear tabs, consistent cards and buttons, everything keyboard reachable with 44px targets. Changed:
1. Header links "Pupils · Question bank" on every tutor page. Why: the bank was only reachable from the pupils list, so from a pupil or the live console you had to go back first. The current page is marked.
2. Plan on a phone: the lesson card's buttons (Join Meet, Topics, Edit) now sit on their own row under the title, so the title and "Join Meet" no longer wrap into narrow columns.
3. Live console: the Start button says "Start practice run" when Practice run is ticked, so you can't think you're starting the real lesson.
4. Live console: "From the library" is grouped into "Your visuals" and "PhET simulations" instead of one list of 82.
5. "Remove its data" on Lessons done has a proper tap height (it was a tiny link).
Left alone on purpose: anything bigger (layout of the console, Plan intro text), per your "no major redesigns".

## Finish
Finished 01:09 UTC. Everything is live on tutor.williamparsons.me (published twice: tasks 1-6 at about 00:56, tasks 7-10 at about 01:09) and checked on the live site after each publish. Security advisors unchanged from the baseline after all three database changes. Nothing got stuck.

Needs you (nothing blocking today's lesson):
1. Charts: nothing is on ZiChen's dashboard until you press "Send to ZiChen" on a chart in Insights.
2. Two older practice runs are still counting on his record: Fri 11 Dec 20:33 (9 of 9 right). If you don't want it in his scores, use Remove its data in Work › Lessons done. I left it, since it wasn't mine to remove.
3. Topic tiles now move by themselves; tap one and choose a status if you disagree, and it stays as you set it.

Commits: cd3d19f, 8bdbb81, 21d6168, d0513df, 3e805ef, 09ee166, 9207c17, d3e71d0 (plus this log).
Database (all additive, backups first): insight_shares table; 50 visual links on bank questions plus a triangle visual (backup.bank_question_visuals_202612120105); skills.status_manual column (backup.skills_202612120115). Rollbacks in supabase/rollbacks.
