-- New bank questions for Lesson 2 (William, 12 Dec): one warm-up interview question, and prime / factor-tree practice
-- for what ZiChen found hard in Lesson 1 (checking primes, counting primes in a range, prime factors).
create table backup.bank_questions_202612121800 as table public.bank_questions;
create table backup.bank_question_visuals_202612121800 as table public.bank_question_visuals;

insert into public.bank_questions (id, subject, topic_key, years, type, prompt, options, answer, hints, pen, steps, challenge, organic, games, origin, year_core, iseb_core) values
('Q0169', 'Interview', 'interview.speaking', '{4,5,6}', 'text',
 'Warm-up: If you could invent anything, what would it be, and how would you test it?', '{}', '',
 '{"What problem would it solve, and for whom?","How would it work? Draw it if that helps.","How would you know it works? What would you measure?"}', false,
 '{"type":"text","year":4,"iseb":false,"pen":false,"prompt":"Warm-up: Tell me about a weekend you really enjoyed. What made it so good?","hints":["Where were you, and who was there?","What was the best moment?","Would you do it again? What would you change?"],"answer":null}',
 '{"type":"text","year":6,"iseb":false,"pen":false,"prompt":"Warm-up: Invent a new sport. What are the rules, how do you score, and how does someone win?","hints":["What do you need to play it?","How do you score a point?","What stops it being unfair?"],"answer":null}',
 true, '{}', 'Lesson 2 warm-up', 5, false),

('Q0170', 'Maths', 'maths.primes', '{5,6}', 'number',
 'How many prime numbers are there between 80 and 90?', '{}', '2',
 '{"Cross out the even numbers and 85 straight away.","Add the digits of 81 and 87. Are the totals in the 3 times table?","What''s left? Does 7 go into either of them?"}', true,
 '{"type":"choice","year":5,"iseb":true,"pen":false,"prompt":"Is 83 prime?","options":["prime","not prime"],"answer":"prime","hints":["Is it even? Does it end in 5?","8 + 3 = 11. Is 11 in the 3 times table?","7 × 11 = 77 and 7 × 12 = 84. Does 7 go in?"]}',
 '{"type":"number","year":6,"iseb":true,"pen":true,"prompt":"How many prime numbers are there between 90 and 100?","answer":"1","hints":["Cross out the evens and 95.","Add the digits of 91, 93 and 99.","7 × 13 = 91. What''s left?"]}',
 true, '{prime-time}', 'Lesson 2: primes', 5, true),

('Q0171', 'Maths', 'maths.primes', '{4,5,6}', 'choice',
 'Is 87 prime?', '{"prime","not prime"}', 'not prime',
 '{"Add its digits: 8 + 7.","15 is in the 3 times table, so 3 goes into 87.","87 = 3 × 29, so it has more than two factors."}', false,
 '{"type":"choice","year":4,"iseb":true,"pen":false,"prompt":"Is 21 prime?","options":["prime","not prime"],"answer":"not prime","hints":["Which times table is 21 in?","3 × 7 = 21."]}',
 '{"type":"choice","year":6,"iseb":true,"pen":false,"prompt":"Which of these is the only prime: 51, 57, 87, 89?","options":["51","57","87","89"],"answer":"89","hints":["Add the digits of each one.","5 + 1, 5 + 7 and 8 + 7 are all in the 3 times table.","Check 89 with 7: 7 × 12 = 84, 7 × 13 = 91."]}',
 true, '{prime-time}', 'Lesson 2: primes', 5, true),

('Q0172', 'Maths', 'maths.primes', '{5}', 'choice',
 'To check whether 97 is prime, which numbers do you need to test?',
 '{"2, 3, 5 and 7","every number from 2 to 96","only 2 and 3","only the odd numbers"}', '2, 3, 5 and 7',
 '{"If 9 went into a number, 3 would too. So you only need to test prime numbers.","7 × 7 = 49 and 11 × 11 = 121. For a number under 100, the smallest factor can''t be bigger than 7."}', false,
 null, null, true, '{prime-time}', 'Lesson 2: primes', 5, true),

('Q0173', 'Maths', 'maths.primes', '{5,6}', 'choice',
 'Write 60 as a product of prime numbers.', '{"2 × 2 × 3 × 5","2 × 30","4 × 3 × 5","2 × 3 × 10"}', '2 × 2 × 3 × 5',
 '{"Start a factor tree: 60 = 2 × 30.","Keep splitting: 30 = 2 × 15, then 15 = 3 × 5.","Circle the primes at the ends of the branches and multiply them back together."}', true,
 '{"type":"choice","year":5,"iseb":true,"pen":false,"prompt":"Write 12 as a product of prime numbers.","options":["2 × 2 × 3","2 × 6","3 × 4","1 × 12"],"answer":"2 × 2 × 3","hints":["12 = 2 × 6.","6 = 2 × 3. Are all the ends prime now?"]}',
 '{"type":"choice","year":6,"iseb":false,"pen":true,"prompt":"Write 84 as a product of prime numbers.","options":["2 × 2 × 3 × 7","2 × 42","4 × 3 × 7","2 × 3 × 14"],"answer":"2 × 2 × 3 × 7","hints":["84 = 2 × 42.","42 = 2 × 21, and 21 = 3 × 7."]}',
 true, '{prime-time}', 'Lesson 2: prime factors', 5, true),

('Q0174', 'Maths', 'maths.hcf-lcm', '{5,6}', 'number',
 '12 = 2 × 2 × 3 and 18 = 2 × 3 × 3. Multiply the primes they share to find the highest common factor.', '{}', '6',
 '{"Which primes are in both lists? Pair them up one at a time.","They share one 2 and one 3.","2 × 3 = 6. Check: 6 goes into 12 and 18."}', true,
 '{"type":"number","year":5,"iseb":true,"pen":false,"prompt":"What is the biggest number that goes into both 12 and 18?","answer":"6","hints":["List the factors of 12: 1, 2, 3, 4, 6, 12.","Which of those go into 18 too?"]}',
 '{"type":"number","year":6,"iseb":false,"pen":true,"prompt":"Use factor trees to find the highest common factor of 36 and 60.","answer":"12","hints":["36 = 2 × 2 × 3 × 3 and 60 = 2 × 2 × 3 × 5.","They share 2, 2 and 3.","2 × 2 × 3 = 12."]}',
 true, '{prime-time}', 'Lesson 2: prime factors', 6, false);

-- The factor-tree visual goes with the prime-factor questions.
insert into public.bank_question_visuals (question_id, visual_id, sort_order) values
('Q0173', '551c1095-c114-543f-8017-b3b74b9c24e2', 0),
('Q0174', '551c1095-c114-543f-8017-b3b74b9c24e2', 0),
('Q0170', '9f2b5cc6-f0ac-5bf8-b84b-e4cb4c0591bb', 0)
on conflict do nothing;
