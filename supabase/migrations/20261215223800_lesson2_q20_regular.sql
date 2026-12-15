-- Lesson 2 Q20 (regular polygons): core becomes a 4-way choice (equilateral triangle); Steps: is a rectangle equal-sided? (No); Challenge: equal sides but not regular (rhombus).
create table if not exists backup.assignments_202612152238 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152238 as
  select k.* from public.assignment_keys k join backup.assignments_202612152238 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q23' then (e - 'bank_id') || '{
      "type": "choice", "iseb": true,
      "prompt": "Which of these is a regular polygon?",
      "options": ["rhombus", "rectangle", "equilateral triangle", "kite"],
      "hints": ["Regular means ALL sides equal AND ALL angles equal.", "A rectangle has equal angles but not equal sides. A rhombus is the other way round.", "Which shape has both?"],
      "steps": {"pen": false, "iseb": true, "type": "choice", "year": 4,
        "prompt": "A regular polygon has all its sides equal and all its angles equal. Are all the sides of a rectangle equal?",
        "options": ["Yes", "No"],
        "hints": ["Think of a long, thin rectangle.", "Its long sides are longer than its short sides."]},
      "challenge": {"pen": false, "iseb": true, "type": "choice", "year": 6,
        "prompt": "Which of these has all its sides equal but is NOT a regular polygon?",
        "options": ["square", "rhombus", "equilateral triangle", "regular hexagon"],
        "hints": ["Check both rules for each shape: equal sides? equal angles?", "Three of these pass both tests.", "Which one has equal sides but some wide and some narrow angles?"]}}'::jsonb else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q23": "equilateral triangle", "q23.steps": "No", "q23.challenge": "rhombus"}'::jsonb where assignment_id = v_a;
end $do$;
