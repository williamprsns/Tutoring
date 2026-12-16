-- 1. assignment_versions: every time William edits a question pack, the old questions and answers are kept here first,
--    so nothing he removes is lost and any edit can be undone. Tutor only (answers are in it).
-- 2. Lesson 2 homework made simpler: 5 questions at Steps level (homework practises; lessons push).
create table if not exists public.assignment_versions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  questions jsonb not null,
  answers jsonb,
  note text,
  saved_at timestamptz not null default now(),
  saved_by uuid default auth.uid()
);
create index if not exists assignment_versions_a on public.assignment_versions (assignment_id, saved_at desc);
alter table public.assignment_versions enable row level security;
create policy assignment_versions_tutor on public.assignment_versions for all
  using ((select private.is_tutor())) with check ((select private.is_tutor()));

create table backup.assignments_202612162359 as table public.assignments;
create table backup.assignment_keys_202612162359 as table public.assignment_keys;

insert into public.assignment_versions (assignment_id, questions, answers, note)
select a.id, a.questions, k.answers, 'Before making Lesson 2 homework simpler (7 → 5 questions)'
from public.assignments a join public.assignment_keys k on k.assignment_id = a.id
where a.id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';

update public.assignments set points = 5,
  instructions = 'Five short questions on what we did in Lesson 2. Use the hints and pictures if you get stuck.',
  questions = $q$[
   {"id":"p1","type":"choice","year":4,"pen":false,"marks":1,"label":"Prime numbers","topic":"maths.primes",
    "prompt":"A prime number only divides by 1 and itself. Which of these is prime?",
    "options":["9","15","7","21"],
    "hints":["Try dividing each one by 3.","9 = 3 × 3, 15 = 3 × 5, 21 = 3 × 7.","Which one is left?"]},
   {"id":"h1","type":"text","year":4,"pen":false,"marks":1,"label":"Prime ladder","topic":"maths.primes",
    "prompt":"Use the prime ladder: keep dividing by the smallest prime that goes in. Write 12 as a product of prime numbers.",
    "widget":{"kind":"tree","root":12},
    "hints":["12 is even, so divide by 2: 12 = 2 × 6.","6 is even too: 6 = 2 × 3.","Stop when every number is prime: 2, 2 and 3."]},
   {"id":"h3","type":"number","year":4,"pen":false,"marks":1,"label":"Letter positions","topic":"reasoning.codes",
    "prompt":"A is 1, B is 2, and so on. What number is the letter W?",
    "hints":["W comes after M (13), so count back from Z = 26.","Z is 26, Y is 25, X is 24.","One more step back."]},
   {"id":"h5","type":"text","year":4,"pen":false,"marks":1,"label":"Transparent, translucent, opaque","topic":"science.light",
    "prompt":"Sort these by how much light gets through them.",
    "widget":{"kind":"sort","groups":["Transparent","Translucent","Opaque"],"items":["tissue paper","a brick","clear glass","cling film","frosted glass","a wooden door"]},
    "hints":["Transparent: you can see clearly through it.","Translucent: some light gets through, but it looks blurry.","Opaque: no light gets through at all."]},
   {"id":"h7","type":"text","year":4,"pen":true,"marks":1,"label":"Path round a pond","topic":"maths.area",
    "prompt":"A pond is 6 m long and 4 m wide. A path 1 m wide goes all the way round it. How long and how wide is the big rectangle (pond and path together)?",
    "widget":{"kind":"boxes","ask":["Length (m)","Width (m)"]},
    "hints":["Look at the picture: the path is on BOTH ends.","So the length grows by 1 m at each end: 6 + 1 + 1.","Do the same for the width: 4 + 1 + 1."]}
  ]$q$::jsonb
where id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';

update public.assignment_keys set answers = $k${
  "p1":"7",
  "h1":"2 × 2 × 3",
  "h3":"23",
  "h5":"Transparent: clear glass, cling film; Translucent: frosted glass, tissue paper; Opaque: a brick, a wooden door",
  "h7":"8, 6"
}$k$::jsonb
where assignment_id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';

update public.homework_items set title = 'Lesson 2 homework: five quick questions'
where ref = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
update public.assignments set title = 'Lesson 2 homework: five quick questions' where id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
