-- Lesson 2 Q21 (types of triangle): core is a triangle from its angles (47, 86, 47 → isosceles); Steps is the vocabulary
-- (three equal sides → equilateral); Challenge is the isosceles "two answers" case (64° → 58 and 58, or 64 and 52),
-- answered in two boxes. Adds a "Types of triangle" notes card (worked example uses 70°, not 64°) linked to q24.
create table if not exists backup.assignments_202612152245 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152245 as
  select k.* from public.assignment_keys k join backup.assignments_202612152245 b on b.id = k.assignment_id;
do $do$
declare v_a uuid; v_v uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q24' then (e - 'bank_id') || '{
      "type": "choice", "pen": false, "iseb": true, "topic": "maths.triangles",
      "prompt": "A triangle has angles of 47°, 86° and 47°. What type of triangle is it?",
      "options": ["equilateral", "isosceles", "scalene", "right-angled"],
      "hints": ["No sides are given, so look at the angles.", "Two of the angles are the same.", "Two equal angles means two equal sides."],
      "steps": {"pen": false, "iseb": true, "type": "choice", "year": 4,
        "prompt": "A triangle with all three sides equal is called…",
        "options": ["equilateral", "isosceles", "scalene", "right-angled"],
        "hints": ["Equi- means equal.", "Like an equator splitting the Earth into equal halves."]},
      "challenge": {"pen": true, "iseb": true, "type": "text", "year": 6,
        "prompt": "An isosceles triangle has an angle of 64°. There are TWO different triangles it could be. Find the missing angles in each.",
        "widget": {"kind": "boxes", "ask": ["If 64° is the odd angle, each of the equal angles is", "If 64° is one of the equal pair, the odd angle is"]},
        "hints": ["64° could be the odd one out, or one of the two equal angles. Try both.", "Odd one out: the other two share 180 − 64 = 116.", "One of the pair: 64 + 64 = 128, and 180 − 128 is the odd angle."]}}'::jsonb else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q24": "isosceles", "q24.steps": "equilateral", "q24.challenge": "58, 52"}'::jsonb where assignment_id = v_a;
  insert into public.visuals (title, kind, params, note)
    values ('Types of triangle', 'triangletypes', '{"angle": 70}'::jsonb, 'Notes: equilateral, isosceles, scalene, right-angled. Equal sides and equal angles come in pairs. An isosceles angle can give two answers.')
    returning id into v_v;
  insert into public.visual_links (assignment_id, question_id, visual_id, sort_order) values (v_a, 'q24', v_v, 0);
end $do$;
