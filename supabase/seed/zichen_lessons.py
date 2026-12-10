# Builds the SQL that loaded ZiChen's 10 lessons (run: python3 zichen_lessons.py). The password placeholder __PW__ is filled in by hand, never committed.
import json
def _isnum(a):
    try:
        float(a.replace(",",""))
        return True
    except Exception:
        return False
def esc(s): return "'" + str(s).replace("'", "''") + "'"
def Q(prompt, ans=None, opts=None, marks=None):
    return (prompt, ans, opts, marks)
L = [
 dict(t="2026-12-12T15:00:00Z", title="Lesson 1: Swim maths and getting started", focus="number sense through swimming splits, and a short diagnostic",
  meet="https://meet.google.com/whb-pxyi-juu", game="swim-splits", sim=None, subject="Maths", strand="Number and calculation",
  goals=["Round any number to the nearest 10, 100 or 1,000", "Add decimal times like 31.4 s + 33.9 s", "Convert seconds into minutes and seconds", "Find the mean of a set of lap times", "Work out speed = distance ÷ time"],
  practice=[Q("Round 47,863 to the nearest 1,000.","48000"),Q("A 100 m race has splits of 31.4 s and 33.9 s. Total time in seconds?","65.3"),Q("Write 65.3 seconds in minutes and seconds.","1:05.3",["1:05.3","1:53","0:65.3","6:53"]),Q("Find the mean of 42, 38, 40 and 44.","41"),Q("A swimmer covers 100 m in 80 s. Speed in metres per second?","1.25"),Q("Which is largest?","0.7",["0.7","0.65","0.08","0.699"]),Q("Estimate 398 × 21 by rounding each number first.","8000"),Q("Write 3,060,040 in words.",None)]),
 dict(t="2026-12-16T15:00:00Z", title="Lesson 2: Shape detectives", focus="polygons, triangles and area with the PhET Area Builder", meet=None, game="polygon-hunter", sim=("area-builder","Area Builder"), subject="Maths", strand="Geometry",
  goals=["Name polygons from 3 to 10 sides", "Tell equilateral, isosceles, scalene and right-angled triangles apart", "Explain regular versus irregular polygons", "Use angles in a triangle add to 180° to find a missing angle", "Find the area of rectangles and L-shapes, and perimeters"],
  practice=[Q("How many sides does an octagon have?","8"),Q("Two angles of a triangle are 47° and 68°. What is the third?","65"),Q("A triangle with exactly two equal sides is…","isosceles",["equilateral","isosceles","scalene","right-angled"]),Q("Is a rhombus that is not a square a regular polygon?","No",["Yes","No"]),Q("Area of a rectangle 9 cm by 7 cm, in cm²?","63"),Q("Perimeter of a square with sides of 13 cm?","52"),Q("An L-shape is a 10 × 8 rectangle with a 4 × 3 corner cut out. Area?","68"),Q("The interior angles of any quadrilateral add up to how many degrees?","360")]),
 dict(t="2026-12-19T15:00:00Z", title="Lesson 3: Forces in the pool and on the pitch", focus="forces and motion through swimming and hockey, with PhET Forces and Motion", meet=None, game="hockey-forces", sim=("forces-and-motion-basics","Forces and Motion: Basics"), subject="Science", strand="Forces",
  goals=["Describe forces as pushes and pulls, measured in newtons", "Work out a resultant force from two opposite forces", "Explain balanced and unbalanced forces", "Explain friction and water resistance, and why swimmers streamline", "Calculate weight = mass × 10 N/kg"],
  practice=[Q("Force is measured in…","newtons",["newtons","kilograms","joules","metres"]),Q("What is the weight of a 4 kg mass on Earth (10 N/kg), in N?","40"),Q("A box is pushed 30 N left and 50 N right. Size of the resultant force in N?","20"),Q("A swimmer glides at a steady speed. The forces on her are…","balanced",["balanced","unbalanced"]),Q("Which force slows a swimmer down?","water resistance",["water resistance","gravity","upthrust","magnetism"]),Q("An object weighs 250 N on Earth. What is its mass in kg?","25"),Q("Why do swimmers wear tight caps and streamline their bodies? Explain using forces.",None),Q("Predict: you hit a hockey ball with the same force on ice and on grass. Which goes further, and why?",None)]),
 dict(t="2026-12-22T10:00:00Z", title="Lesson 4: Fractions, decimals and percentages", focus="fractions, decimals and percentages, plus a first 10-minute timed sprint", meet=None, game="fraction-cricket", sim=("fractions-intro","Fractions: Intro"), subject="Maths", strand="Fractions, decimals and percentages",
  goals=["Find a fraction of an amount", "Make equivalent fractions and simplify", "Convert between fractions, decimals and percentages", "Find a percentage of an amount, including a discount", "Order a mix of fractions, decimals and percentages"],
  practice=[Q("What is 3/5 of 45?","27"),Q("4/7 = ?/28","16"),Q("Write 0.35 as a percentage (just the number).","35"),Q("What is 15% of 80?","12"),Q("Write 3/8 as a decimal.","0.375"),Q("Which is largest?","5/8",["5/8","0.6","61%","3/5"]),Q("Simplify 18/24.","3/4"),Q("A £60 coat is reduced by 25%. New price in pounds?","45")],
  timed=("10-minute FDP sprint", 10, [Q("1/4 of 36","9"),Q("2/3 of 27","18"),Q("10% of 350","35"),Q("0.6 as a percentage (just the number)","60"),Q("1/5 as a decimal","0.2"),Q("75% of 48","36"),Q("Simplify 5/10","1/2"),Q("7/10 of 90","63"),Q("20% of 15","3"),Q("1.5 as a percentage (just the number)","150")])),
 dict(t="2026-12-28T10:00:00Z", title="Lesson 5: Primes, puzzles and speaking up", focus="factors, multiples and primes, plus a first go at interview practice: thinking aloud", meet=None, game="prime-time", sim=None, subject="Maths", strand="Factors, multiples and primes",
  goals=["Test whether a number up to 100 is prime", "Find the highest common factor of two numbers", "Find the lowest common multiple, and use it in a timetable problem", ("Talk about something I love for two minutes without stopping","Interview"), ("Think aloud on a puzzle I haven't seen, saying what I'd try first","Interview")],
  practice=[Q("Is 51 prime?","not prime",["prime","not prime"]),Q("Highest common factor of 36 and 60?","12"),Q("Lowest common multiple of 6 and 8?","24"),Q("What is the first prime number after 89?","97"),Q("Add up the first five prime numbers.","28"),Q("Buses leave every 12 and every 18 minutes, both at 9:00. How many minutes until they next leave together?","36"),Q("What is 13²?","169"),Q("List all the factors of 28.",None)]),
 dict(t="2027-01-02T10:00:00Z", title="Lesson 6: Equations that balance", focus="solving equations with the PhET Equality Explorer, and checking answers", meet=None, game="balance-scales", sim=("equality-explorer","Equality Explorer"), subject="Maths", strand="Algebra",
  goals=["Explain that = means both sides balance", "Solve one-step equations like x + 17 = 41 and 7x = 91", "Solve two-step equations like 3x + 5 = 32", "Turn a 'think of a number' puzzle into an equation", "Check an answer by putting it back in"],
  practice=[Q("x + 17 = 41. What is x?","24"),Q("7x = 91. What is x?","13"),Q("3x + 5 = 32. What is x?","9"),Q("x ÷ 4 = 9. What is x?","36"),Q("5x − 8 = 27. What is x?","7"),Q("I think of a number, double it and add 7. I get 31. What was my number?","12"),Q("Which value of x makes 4x + 3 = 23 true?","5",["4","5","6","7"]),Q("2x + 3 = x + 10. What is x?","7")]),
 dict(t="2027-01-05T18:30:00Z", title="Lesson 7: Patterns and codes", focus="sequences, codes and spatial reasoning for the pre-test", meet=None, game="pattern-breaker", sim=None, subject="Reasoning", strand="Patterns and codes",
  goals=["Find the rule in a sequence that adds or subtracts", "Spot sequences that multiply, and square numbers", "Continue a Fibonacci-style sequence", "Crack a letter-shift code", "Picture a cube from its net"],
  practice=[Q("Next number: 3, 7, 11, 15, …","19"),Q("Next number: 2, 6, 18, 54, …","162"),Q("Next number: 1, 4, 9, 16, 25, …","36"),Q("Next number: 2, 3, 5, 8, 13, …","21"),Q("Next number: 100, 93, 86, 79, …","72"),Q("If CAT is written DBU, how is DOG written?","EPH"),Q("How many squares make the net of a cube?","6"),Q("If A = 1, B = 2, C = 3 and so on, what word is 8, 9?","HI")]),
 dict(t="2027-01-09T15:00:00Z", title="Lesson 8: The science of music", focus="sound and waves through the clarinet and piano, with PhET Waves Intro", meet=None, game="pitch-perfect", sim=("waves-intro","Waves Intro"), subject="Science", strand="Sound",
  goals=["Explain that sounds are made by vibrations", "Link frequency to pitch and amplitude to loudness", "Explain why sound can't travel through space", "Use the speed of sound to find how far away a storm is", "Explain how a clarinet's keys change the note"],
  practice=[Q("Sounds are made by…","vibrations",["vibrations","light","heat","magnets"]),Q("A higher frequency sounds…","higher in pitch",["higher in pitch","louder","quieter","lower in pitch"]),Q("A bigger amplitude sounds…","louder",["louder","higher","lower","slower"]),Q("Sound travels 340 m/s. Thunder comes 4 s after the lightning. How far away is the storm, in metres?","1360"),Q("Can sound travel through space?","no",["yes","no"]),Q("What is the frequency one octave above 440 Hz, in Hz?","880"),Q("Covering more holes on a clarinet makes the air column longer, so the note is…","lower",["lower","higher"]),Q("Plan a fair test to find which material muffles sound best. What would you change, measure and keep the same?",None)]),
 dict(t="2027-01-12T18:30:00Z", title="Lesson 9: Ratio and a mixed timed paper", focus="ratio and proportion, then a 20-minute mixed paper in the pre-test style", meet=None, game="recipe-relay", sim=None, subject="Maths", strand="Ratio and proportion",
  goals=["Write and simplify ratios", "Share an amount in a given ratio", "Scale a recipe up or down", "Find the better value with unit prices", "Use scales and speed as proportion"],
  practice=[Q("Share 35 in the ratio 2:3. How big is the bigger share?","21"),Q("Simplify 12:18.","2:3"),Q("A recipe for 4 people uses 300 g of flour. How much for 6 people, in grams?","450"),Q("3 pens cost 87p. How much do 5 pens cost, in pence?","145"),Q("On a map with scale 1:50,000, 4 cm is how many km?","2"),Q("Which is better value?","12 eggs for £2.76",["6 eggs for £1.50","12 eggs for £2.76"]),Q("Boys to girls is 3:4. There are 12 boys. How many girls?","16"),Q("A train goes 150 km in 2.5 hours. Speed in km/h?","60")],
  timed=("20-minute mixed paper", 20, [Q("2.5 × 4","10"),Q("3/4 of 120","90"),Q("15% of 60","9"),Q("The first prime after 23","29"),Q("Two angles of a triangle are 52° and 73°. The third angle?","55"),Q("4x − 5 = 19. x = ?","6"),Q("Next: 1, 4, 9, 16, …","25"),Q("Share 40 in the ratio 3:5. The bigger share?","25"),Q("Area of a 12 cm by 8 cm rectangle, in cm²","96"),Q("0.45 as a percentage (just the number)","45"),Q("Lowest common multiple of 4 and 10","20"),Q("7² − 5²","24"),Q("1000 − 367","633"),Q("Round 6.47 to one decimal place","6.5"),Q("2 hours 45 minutes in minutes","165")])),
 dict(t="2027-01-16T15:00:00Z", title="Lesson 10: Mock interview and review", focus="a mock interview, a creative writing taster and a look back at everything so far", meet=None, game="boss-level", sim=None, subject="Interview", strand="Interview and writing",
  goals=["Answer an interview question with a point, an example and a why", "Discuss a book I've read and what I'd change about it", ("Write a story opening that grabs the reader","English"), ("Punctuate speech correctly","English"), ("Proofread my own work and fix three mistakes","English")],
  practice=[Q("What is 3/5 of 35?","21"),Q("6x + 2 = 50. What is x?","8"),Q("Thunder comes 3 s after lightning (sound 340 m/s). How far away, in metres?","1020"),Q("Write the opening paragraph of a story set at a swimming gala. Use speech marks correctly at least once.",None),Q("Correct the punctuation: lets go said tom its nearly time for the race",None)]),
]
STU = "zichen"
out = []
out.append("""-- ZiChen's account, profile, 10 lessons with 5 goals each, practice sets, games, sims and timed tests.
do $$
declare
  v_id uuid;
  v_lesson uuid;
  v_a uuid;
begin
  select id into v_id from auth.users where email = 'zichen@students.tutor.williamparsons.me';
  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', 'zichen@students.tutor.williamparsons.me',
      extensions.crypt(__PW__, extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"username":"zichen"}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, jsonb_build_object('sub', v_id::text, 'email', 'zichen@students.tutor.williamparsons.me'), 'email', v_id::text, now(), now(), now());
    insert into public.profiles (id, role, username, display_name) values (v_id, 'student', 'zichen', 'ZiChen');
  end if;
""")
profile = """Year 5 at Holmewood House, top set in maths. Aiming for Eton: register by 31 Aug 2027, ISEB pre-test by 30 Nov 2027, then the Eton List Test and interview.

Loves maths, DT and science. Swims in the club squad, plays hockey and cricket (good bowler). Plays piano and clarinet, in the school orchestra and junior choir; played for Tonbridge's Head of Music as a possible music scholar. Prefers visual learning. A little shy until comfortable, so build confidence with talking and interview practice.

CAT4 Year 4: verbal 132, quantitative 141, non-verbal 141, spatial 134 (mean 137). Year 5: verbal 130, quantitative 131, non-verbal 120, spatial 133 (mean 129). Non-verbal dipped most.
Year 4 report: maths 88%, English standardised score 119.
School targets: check that equations balance, show working, learn shape vocabulary (triangle types, regular and irregular polygons); support science predictions with reasons; speech punctuation and proofreading.
Time pressure on assessments is a known weak spot, so short timed sprints build up gradually.
Family: mum Jing Wei (main contact), dad Yeming Huang (software developer, keen to make a game with him).
Each lesson: 5 things to learn, 1 game built together, practice questions to apply it."""
out.append(f"""  insert into public.students (id, year_group, school, goal, interests, profile_notes, parent_name, parent_email, notify_email)
  values (v_id, 'Year 5', 'Holmewood House', 'Eton (ISEB pre-test by Nov 2027)', array['swimming','hockey','cricket','piano','clarinet','maths','DT','science'],
    {esc(profile)}, 'Jing Wei', 'sunnywei810@gmail.com', 'studio@williamparsons.me')
  on conflict (id) do update set year_group = excluded.year_group, school = excluded.school, goal = excluded.goal, interests = excluded.interests,
    profile_notes = excluded.profile_notes, parent_name = excluded.parent_name, parent_email = excluded.parent_email;
  delete from public.lessons where student_id = v_id;
  delete from public.skills where student_id = v_id;
  delete from public.assignments where student_id = v_id;
end $$;
""")
order = 0
for i, l in enumerate(L, 1):
    out.append("-- LESSON %d\ndo $$\ndeclare v_id uuid; v_lesson uuid; v_a uuid;\nbegin\n  select id into v_id from public.profiles where username = 'zichen';" % i)
    start = l["t"]
    gl = [(g, l["subject"]) if isinstance(g, str) else g for g in l["goals"]]
    plan = "This lesson you'll learn to:\n" + "\n".join(f"{n}. {g[0]}" for n, g in enumerate(gl, 1))
    plan += "\n\nHow it goes: warm-up puzzle (5 min), learn it" + (f" with the {l['sim'][1]} simulation" if l["sim"] else "") + " (20 min), practice questions together (15 min), design and play the game (15 min), recap (5 min)."
    hw = f"Finish the practice questions, then play {l['game'].replace('-', ' ').title()} and beat your best score."
    out.append(f"""  insert into public.lessons (student_id, starts_at, ends_at, title, focus, plan, homework, meet_url, notified_at)
  values (v_id, '{start}', '{start}'::timestamptz + interval '1 hour', {esc(l['title'])}, {esc(l['focus'])}, {esc(plan)}, {esc(hw)}, {esc(l['meet']) if l['meet'] else 'null'}, {"now()" if i == 1 else "null"})
  returning id into v_lesson;""")
    for g, sub in gl:
        order += 1
        out.append(f"  insert into public.skills (student_id, subject, strand, title, sort_order, lesson_id) values (v_id, {esc(sub)}, {esc(l['strand'] if sub == l['subject'] else ('Speaking' if sub == 'Interview' else 'Writing'))}, {esc(g)}, {order}, v_lesson);")
    due = f"'{start}'::timestamptz + interval '{(i < 10) and 3 or 7} days'"
    def qset(title, kind, qs, minutes=None, points=15):
        questions, answers = [], {}
        for n, (p, a, o, m) in enumerate(qs, 1):
            q = {"id": f"q{n}", "prompt": p, "type": "choice" if o else ("number" if a and _isnum(a) else "text")}
            if o: q["options"] = o
            if m: q["marks"] = m
            questions.append(q)
            if a is not None: answers[f"q{n}"] = a
        return f"""  insert into public.assignments (student_id, kind, subject, title, instructions, time_limit_seconds, questions, source, due_at, lesson_id, points)
  values (v_id, '{kind}', {esc(l['subject'] if l['subject'] != 'Interview' else 'Mixed')}, {esc(title)}, {esc("Show your working on paper. Questions without an automatic answer are marked by William." if kind == 'practice' else "The timer starts when you press Start. Do the ones you know first, then come back.")}, {minutes * 60 if minutes else 'null'}, {esc(json.dumps(questions, ensure_ascii=False))}::jsonb, 'Written by William for ZiChen', {due}, v_lesson, {points})
  returning id into v_a;
  insert into public.assignment_keys (assignment_id, answers) values (v_a, {esc(json.dumps(answers, ensure_ascii=False))}::jsonb);"""
    out.append(qset(f"Lesson {i} practice", "practice", l["practice"]))
    out.append(f"""  insert into public.assignments (student_id, kind, subject, title, instructions, url, due_at, lesson_id, points)
  values (v_id, 'game', {esc(l['subject'] if l['subject'] != 'Interview' else 'Mixed')}, {esc(l['game'].replace('-', ' ').title())}, 'Reach the finish in 60 seconds. Try to beat your best score three times.', '/games/{l['game']}/index.html', {due}, v_lesson, 10);""")
    if l["sim"]:
        out.append(f"""  insert into public.assignments (student_id, kind, subject, title, instructions, url, source, due_at, lesson_id, points)
  values (v_id, 'simulation', {esc(l['subject'])}, {esc(l['sim'][1])}, 'Explore for 10 minutes. Write down one thing that surprised you to tell William.', 'https://phet.colorado.edu/sims/html/{l['sim'][0]}/latest/{l['sim'][0]}_all.html?locale=en', 'PhET Interactive Simulations, University of Colorado Boulder (CC BY 4.0)', {due}, v_lesson, 10);""")
    if l.get("timed"):
        tt, mins, qs = l["timed"]
        out.append(qset(tt, "timed_test", qs, mins, 20))
    out.append("end $$;")
sql = "\n".join(out)
open("zichen_lessons.sql", "w").write(sql)
print(len(sql))
