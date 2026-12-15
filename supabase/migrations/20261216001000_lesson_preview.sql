-- Lesson previews for the pupil: once a lesson is booked he can see how many questions there are in each area and a
-- short label for each one ("Prime numbers"), but not the questions themselves. lesson_preview() returns only the
-- id, position, topic and label of each question, so the question text never leaves the database for this page.
-- Also gives every Lesson 2 question its label, and files the dissolving question under mixtures.
create table if not exists backup.assignments_202612160010 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';

update public.assignments set questions = (select jsonb_agg(
    case when true then e || jsonb_strip_nulls(jsonb_build_object('label', ('{"q1": "Interview warm-up", "q4": "Prime numbers", "q5": "Factor trees", "q6": "HCF and LCM", "q8": "Letter codes", "q9": "Odd one out (words)", "q10": "Word analogies", "q11": "Missing words", "q12": "Synonyms", "q13": "Opposites", "q14": "Number sequences", "q15": "Ordering logic", "q16": "Letter values", "q17": "Angles in a triangle", "q18": "Angles in a quadrilateral", "q19": "Angles at a point", "q20": "Compound shapes: area", "q21": "Area and perimeter", "q22": "Angles in polygons", "q23": "Regular polygons", "q24": "Types of triangle", "q25": "Dissolving and separating", "q26": "Reversible changes", "q27": "Life cycles", "q28": "How plants make seeds", "q29": "Light sources", "q30": "Light and materials", "q31": "Circuits", "q32": "Conductors and insulators", "q33": "Shape sequences", "q34": "Rotations", "q35": "Cube nets", "q36": "Symmetry", "q37": "Cubes in 3D", "q38": "Odd one out (shapes)", "q39": "Dice puzzles", "q40": "Movement patterns"}'::jsonb) ->> (e ->> 'id')))
      || case when e ->> 'id' = 'q25' then '{"topic": "science.mixtures"}'::jsonb else '{}'::jsonb end
    end order by o)
  from jsonb_array_elements(questions) with ordinality t(e, o)) where id = (select a.id from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning');

create or replace function public.lesson_preview(p_lesson uuid)
returns table (pos int, question_id text, topic text, label text)
language sql stable security definer set search_path = '' as $$
  select t.o::int, t.e ->> 'id', coalesce(t.e ->> 'topic', ''), coalesce(t.e ->> 'label', '')
    from public.lessons l
    cross join lateral (
      select a.questions from public.assignments a
       where a.lesson_id = l.id and coalesce(a.homework, false) = false and jsonb_typeof(a.questions) = 'array'
       order by a.created_at limit 1) a
    cross join lateral jsonb_array_elements(a.questions) with ordinality t(e, o)
   where l.id = p_lesson
     and (private.is_tutor() or (l.student_id = (select auth.uid()) and l.status::text not in ('draft', 'cancelled')))
   order by t.o;
$$;
revoke all on function public.lesson_preview(uuid) from public, anon;
grant execute on function public.lesson_preview(uuid) to authenticated;
