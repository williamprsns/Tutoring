-- Lesson 2 homework, set from William's general notes: a short question pack (prime ladder, letter positions,
-- see-through materials, separating a mixture, a path round a pond) plus Letter Leap and Separation Station.
-- Inserts only; nothing existing is changed.
with a as (
  insert into public.assignments (id, student_id, kind, subject, title, instructions, questions, points, homework, source)
  values ('5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10', '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Maths, science and reasoning',
    'Lesson 2 homework: practice questions',
    'Seven short questions on what we did in Lesson 2. Use the hints if you get stuck, and the pictures for the prime ladder and the path.',
    $q$[
     {"id":"h1","type":"text","year":5,"pen":false,"marks":1,"label":"Prime ladder","topic":"maths.primes",
      "prompt":"Use the prime ladder: keep dividing by the smallest prime that goes in. Write 84 as a product of prime numbers.",
      "widget":{"kind":"tree","root":84},
      "hints":["84 is even, so start by dividing by 2.","84 ÷ 2 = 42, and 42 ÷ 2 = 21.","21 = 3 × 7, and both of those are prime."]},
     {"id":"h2","type":"text","year":5,"pen":false,"marks":1,"label":"Prime ladder","topic":"maths.primes",
      "prompt":"Now try 126. Write it as a product of prime numbers.",
      "widget":{"kind":"tree","root":126},
      "hints":["126 is even: 126 ÷ 2 = 63.","63 isn't even. Do its digits add up to a multiple of 3? 6 + 3 = 9.","63 ÷ 3 = 21, and 21 = 3 × 7."]},
     {"id":"h3","type":"number","year":5,"pen":false,"marks":1,"label":"Letter positions","topic":"reasoning.codes",
      "prompt":"A is 1, B is 2, and so on. What number is the letter W?",
      "hints":["W is after M (13), so count back from Z = 26.","Z is 26, Y is 25, X is 24.","One more step back."]},
     {"id":"h4","type":"number","year":5,"pen":true,"marks":1,"label":"Letter positions","topic":"reasoning.codes",
      "prompt":"If A = 1, B = 2 and so on, what is the word SUN worth? Add up its letters.",
      "hints":["S, U and N: which are after M? Count those back from Z = 26.","S = 19, U = 21.","N is the letter straight after M (13)."]},
     {"id":"h5","type":"text","year":5,"pen":false,"marks":1,"label":"Transparent, translucent, opaque","topic":"science.light",
      "prompt":"Sort these by how much light gets through them.",
      "widget":{"kind":"sort","groups":["Transparent","Translucent","Opaque"],"items":["tissue paper","a brick","clear glass","greaseproof paper","a metal tray","cling film","frosted glass","a wooden door","clean water"]},
      "hints":["Transparent: you can see clearly through it.","Translucent: some light gets through, but everything looks blurry.","Opaque: no light gets through at all, so it makes a shadow."]},
     {"id":"h6","type":"text","year":5,"pen":false,"marks":1,"label":"Separating a mixture","topic":"science.mixtures",
      "prompt":"Iron filings, sand and salt are all mixed together. Put the steps in order to get all three back.",
      "widget":{"kind":"order","items":["Filter to catch the sand","Evaporate the water to get the salt back","Use a magnet to pull out the iron filings","Add water and stir so the salt dissolves"]},
      "hints":["Which one is magnetic? Take it out first, while everything is dry.","Salt dissolves in water but sand doesn't.","You can only get the salt back once the sand has been filtered out."]},
     {"id":"h7","type":"number","year":5,"pen":true,"marks":1,"label":"Path round a pond","topic":"maths.area",
      "prompt":"A pond is 14 m long and 6 m wide. A path 1 m wide goes all the way round it. What is the area of the path, in m²?",
      "hints":["Draw it. The path adds 1 m on BOTH ends of each side.","So the big rectangle is 16 m by 8 m: 16 × 8 = 128.","Take away the pond: 14 × 6."]}
    ]$q$::jsonb, 7, true, 'Written by William for ZiChen')
  returning id
)
insert into public.assignment_keys (assignment_id, answers)
select id, $k${
  "h1":"2 × 2 × 3 × 7",
  "h2":"2 × 3 × 3 × 7",
  "h3":"23",
  "h4":"54",
  "h5":"Transparent: clean water, clear glass, cling film; Translucent: frosted glass, greaseproof paper, tissue paper; Opaque: a brick, a metal tray, a wooden door",
  "h6":"Use a magnet to pull out the iron filings → Add water and stir so the salt dissolves → Filter to catch the sand → Evaporate the water to get the salt back",
  "h7":"44"
}$k$::jsonb from a;

insert into public.visual_links (assignment_id, question_id, visual_id, sort_order) values
  ('5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10', 'h1', 'f42f18ca-2099-4352-ba3f-20e6c4e1e58d', 0),
  ('5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10', 'h5', 'c90ae2c5-5d63-46ca-979d-de77531e256f', 0),
  ('5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10', 'h7', '10dc3b33-ea98-43f9-8783-a377b1070077', 0);

insert into public.homework_items (student_id, lesson_id, kind, ref, title, position) values
  ('866c1e68-aa63-4c45-abff-99944dc36226', '328be58a-e282-452d-955e-7caea812cb43', 'questions', '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10', 'Lesson 2 homework: practice questions', 0),
  ('866c1e68-aa63-4c45-abff-99944dc36226', '328be58a-e282-452d-955e-7caea812cb43', 'game', 'letter-leap', 'Letter Leap', 1),
  ('866c1e68-aa63-4c45-abff-99944dc36226', '328be58a-e282-452d-955e-7caea812cb43', 'game', 'separation-station', 'Separation Station', 2);

insert into public.student_games (student_id, game) values
  ('866c1e68-aa63-4c45-abff-99944dc36226', 'letter-leap'), ('866c1e68-aa63-4c45-abff-99944dc36226', 'separation-station')
on conflict do nothing;
