-- Lesson 1 general notes rewritten to ZiChen ("you"), friendly, no question numbers. Still private until William shares them.
create table if not exists backup.session_notes_202612131635 as select * from public.session_notes where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92';
update public.session_notes set updated_at = now(), body =
'Great first lesson, ZiChen! You got 46 out of 47 answers right, and you took on lots of the harder Challenge questions too.

What went really well
1. Your mental maths is quick and accurate: adding, place value, rounding and negative numbers.
2. Fractions are a real strength. Finding a fraction of an amount, equivalent fractions, and turning fractions into decimals and percentages all came easily.
3. You solved equations confidently, even the two-step ones.
4. Your explanation of the falling paper was excellent: both sheets weigh the same, but the flat one has more air pushing up against it, so it falls more slowly.

Things to work on
1. Prime numbers. You got there, but it took a while. Here''s a shortcut: for numbers under 100 you only need to test 2, 3, 5 and 7, and adding the digits tells you whether 3 goes in. We''ll also build factor trees, which are easier than the Venn diagram we tried.
2. Decimal points. In one sum you added everything up correctly, but the point went missing (13213 instead of 132.13). Line the points up before you add.
3. Areas of L-shapes. You got them right, so now let''s make them quicker: split the shape into two rectangles first.
4. Square numbers. Try to learn them up to 15 × 15 = 225. They help with primes too.
5. Two science words to look at again: amplitude (how big a sound wave is, which is how loud it sounds) and filtration (using a filter to separate a solid from a liquid).

Next lesson
We''ll start with a quick warm-up chat, then primes and factor trees, shapes and angles, some new science, and our first reasoning puzzles with codes and shapes.'
 where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92';
