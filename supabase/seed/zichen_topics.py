# Re-plans ZiChen's lessons around topic tiles (10 Dec 2026): run python3 zichen_topics.py, then run zichen_topics.sql.
# 1. The fine-grained goals become catalogue topic tiles (skills.topic_key), each keeping its goals in `detail`.
# 2. Lesson 1 becomes a check-up across maths and science, worked through together (no timer).
# 3. Lessons 2-10 get provisional topic tiles, to be adjusted after the check-up data.
# 4. Every practice and test question gets a topic; game assignments go (games now live in the pupil's arcade).
import json
# Reuse the lesson data and helpers from zichen_lessons.py without running its SQL generation.
_src = open("zichen_lessons.py").read()
_ns: dict = {}
exec(_src[: _src.index('STU = "zichen"')], _ns)
L, esc, _isnum = _ns["L"], _ns["esc"], _ns["_isnum"]

TOPICS = {  # key: (subject, strand, title), must match src/portal/data.ts TOPICS
 "maths.mental": ("Maths","Number","Mental arithmetic"), "maths.place-value": ("Maths","Number","Place value and rounding"),
 "maths.decimals": ("Maths","Number","Decimals"), "maths.negatives": ("Maths","Number","Negative numbers"),
 "maths.primes": ("Maths","Number","Prime numbers"), "maths.hcf-lcm": ("Maths","Number","Factors, multiples, HCF and LCM"),
 "maths.powers": ("Maths","Number","Squares, cubes and powers"), "maths.fractions-of": ("Maths","Fractions","Fractions of amounts"),
 "maths.equivalent": ("Maths","Fractions","Equivalent fractions and simplifying"), "maths.fdp": ("Maths","Fractions","Fractions, decimals and percentages"),
 "maths.percentages": ("Maths","Fractions","Percentages of amounts"), "maths.ordering": ("Maths","Fractions","Ordering numbers"),
 "maths.ratio": ("Maths","Ratio","Ratio: sharing and simplifying"), "maths.proportion": ("Maths","Ratio","Proportion, scaling and best buys"),
 "maths.algebra-one": ("Maths","Algebra","One-step equations"), "maths.algebra-two": ("Maths","Algebra","Two-step equations and word puzzles"),
 "maths.sequences": ("Maths","Algebra","Sequences and patterns"), "maths.polygons": ("Maths","Geometry","Polygons and their properties"),
 "maths.triangles": ("Maths","Geometry","Types of triangle"), "maths.angles": ("Maths","Geometry","Angles"),
 "maths.area": ("Maths","Geometry","Area and perimeter"), "maths.time": ("Maths","Measures","Time and units"),
 "maths.speed": ("Maths","Measures","Speed, distance and time"), "maths.mean": ("Maths","Data","Averages"),
 "maths.charts": ("Maths","Data","Charts and tables"), "maths.probability": ("Maths","Data","Probability"),
 "reasoning.codes": ("Reasoning","Verbal","Letter codes and word logic"), "reasoning.spatial": ("Reasoning","Non-verbal","Shapes, nets and rotations"),
 "science.forces": ("Science","Physics","Forces, friction and drag"), "science.weight": ("Science","Physics","Mass, weight and gravity"),
 "science.sound": ("Science","Physics","Sound"), "science.light": ("Science","Physics","Light and shadows"),
 "science.electricity": ("Science","Physics","Electricity and circuits"), "science.space": ("Science","Physics","Earth, Sun and Moon"),
 "science.materials": ("Science","Chemistry","States of matter"), "science.mixtures": ("Science","Chemistry","Mixtures, dissolving and separating"),
 "science.living": ("Science","Biology","Living things and food chains"), "science.body": ("Science","Biology","The human body"),
 "science.plants": ("Science","Biology","Plants"), "science.enquiry": ("Science","Working scientifically","Predictions, fair tests and conclusions"),
 "interview.speaking": ("Interview","Speaking","Talking about my interests"), "interview.thinking": ("Interview","Speaking","Thinking aloud on a new problem"),
 "english.writing": ("English","Writing","Creative writing and punctuation"),
}
ORDER = list(TOPICS)

# The old goals, lesson by lesson, mapped to topic keys (same order as L[i]["goals"]).
GOAL_KEYS = [
 ["maths.place-value","maths.decimals","maths.time","maths.mean","maths.speed"],
 ["maths.polygons","maths.triangles","maths.polygons","maths.angles","maths.area"],
 ["science.forces"]*4 + ["science.weight"],
 ["maths.fractions-of","maths.equivalent","maths.fdp","maths.percentages","maths.ordering"],
 ["maths.primes","maths.hcf-lcm","maths.hcf-lcm","interview.speaking","interview.thinking"],
 ["maths.algebra-one","maths.algebra-one","maths.algebra-two","maths.algebra-two","maths.algebra-one"],
 ["maths.sequences"]*3 + ["reasoning.codes","reasoning.spatial"],
 ["science.sound"]*5,
 ["maths.ratio","maths.ratio","maths.proportion","maths.proportion","maths.proportion"],
 ["interview.speaking","interview.speaking","english.writing","english.writing","english.writing"],
]
detail = {}
for l, keys in zip(L, GOAL_KEYS):
    goals = [g if isinstance(g, str) else g[0] for g in l["goals"]]
    for g, k in zip(goals, keys): detail.setdefault(k, []).append(g)

# Topic of each existing question, by assignment title.
QTOPICS = {
 "Lesson 2 practice": "polygons angles triangles polygons area area area angles",
 "Lesson 3 practice": "s.forces s.weight s.forces s.forces s.forces s.weight s.forces s.enquiry",
 "Lesson 4 practice": "fractions-of equivalent fdp percentages fdp ordering equivalent percentages",
 "10-minute FDP sprint": "fractions-of fractions-of percentages fdp fdp percentages equivalent fractions-of percentages fdp",
 "Lesson 5 practice": "primes hcf-lcm hcf-lcm primes primes hcf-lcm powers hcf-lcm",
 "Lesson 6 practice": "algebra-one algebra-one algebra-two algebra-one algebra-two algebra-two algebra-two algebra-two",
 "Lesson 7 practice": "sequences sequences sequences sequences sequences r.codes r.spatial r.codes",
 "Lesson 8 practice": "s.sound s.sound s.sound s.sound s.sound s.sound s.sound s.enquiry",
 "Lesson 9 practice": "ratio ratio proportion proportion proportion proportion ratio speed",
 "20-minute mixed paper": "decimals fractions-of percentages primes angles algebra-two sequences ratio area fdp hcf-lcm powers mental place-value time",
 "Lesson 10 practice": "fractions-of algebra-two s.sound e.writing e.writing",
}
def full(k): return {"s.": "science.", "r.": "reasoning.", "e.": "english."}.get(k[:2], "maths.") + (k[2:] if k[:2] in ("s.","r.","e.") else k)

# Lesson 1: the check-up. (prompt, answer or None, options or None, topic)
CHECK = [
 ("Warm-up: 48 + 37", "85", None, "maths.mental"),
 ("1000 − 386", "614", None, "maths.mental"),
 ("Round 47,863 to the nearest 1,000.", "48000", None, "maths.place-value"),
 ("Two 50 m lengths took 31.4 s and 33.9 s. Total time in seconds?", "65.3", None, "maths.decimals"),
 ("It's −4 °C outside and 19 °C in the pool hall. How many degrees warmer is the pool hall?", "23", None, "maths.negatives"),
 ("What is 3/5 of 45?", "27", None, "maths.fractions-of"),
 ("Simplify 18/24.", "3/4", ["3/4", "9/12", "2/3", "6/8"], "maths.equivalent"),
 ("Write 0.35 as a percentage (just the number).", "35", None, "maths.fdp"),
 ("A £60 hockey stick has 25% off. New price in pounds?", "45", None, "maths.percentages"),
 ("Which is largest?", "5/8", ["5/8", "0.6", "61%", "3/5"], "maths.ordering"),
 ("Which of these is prime?", "59", ["51", "57", "59", "63"], "maths.primes"),
 ("One bus leaves every 6 minutes, another every 8 minutes. Both leave at 9:00. How many minutes until they next leave together?", "24", None, "maths.hcf-lcm"),
 ("What is 13²?", "169", None, "maths.powers"),
 ("x + 17 = 41. What is x?", "24", None, "maths.algebra-one"),
 ("I think of a number, double it and add 7. I get 31. What was my number?", "12", None, "maths.algebra-two"),
 ("Next number: 2, 3, 5, 8, 13, …", "21", None, "maths.sequences"),
 ("Two angles of a triangle are 47° and 68°. What is the third, in degrees?", "65", None, "maths.angles"),
 ("An L-shape is a 10 cm × 8 cm rectangle with a 4 cm × 3 cm corner cut out. Area in cm²?", "68", None, "maths.area"),
 ("Share 35 sweets in the ratio 2:3. How many in the bigger share?", "21", None, "maths.ratio"),
 ("A recipe for 4 people uses 300 g of flour. How much for 6 people, in grams?", "450", None, "maths.proportion"),
 ("Find the mean of these lap times: 42, 38, 40 and 44 seconds.", "41", None, "maths.mean"),
 ("A swimmer covers 100 m in 80 s. Speed in metres per second?", "1.25", None, "maths.speed"),
 ("A bag has 3 red and 5 blue counters. What's the probability of picking red?", "3/8", ["3/8", "3/5", "5/8", "1/3"], "maths.probability"),
 ("If CAT is written DBU, how is DOG written?", "EPH", None, "reasoning.codes"),
 ("A box is pushed 30 N to the left and 50 N to the right. What is the size of the resultant force, in N?", "20", None, "science.forces"),
 ("What is the weight of a 4 kg mass on Earth (10 N/kg), in N?", "40", None, "science.weight"),
 ("On your clarinet, a higher frequency sounds…", "higher in pitch", ["higher in pitch", "louder", "quieter", "lower in pitch"], "science.sound"),
 ("How do we see a book?", "light bounces off the book into our eyes", ["light bounces off the book into our eyes", "light travels from our eyes to the book", "the book makes its own light", "we don't need light to see"], "science.light"),
 ("Which object in the gap of a circuit would make the bulb light?", "a steel paperclip", ["a steel paperclip", "a plastic ruler", "a rubber", "a wooden lolly stick"], "science.electricity"),
 ("How long does the Earth take to go once round the Sun?", "about 365 days", ["1 day", "about 28 days", "about 365 days", "24 hours"], "science.space"),
 ("Water turning into water vapour is called…", "evaporation", ["melting", "condensing", "evaporation", "freezing"], "science.materials"),
 ("How could you get the salt back out of salty water?", "let the water evaporate", ["let the water evaporate", "filter it", "use a magnet", "freeze it"], "science.mixtures"),
 ("In the food chain grass → rabbit → fox, the fox is a…", "predator", ["producer", "prey", "predator", "plant"], "science.living"),
 ("Which organ pumps blood around your body?", "heart", ["lungs", "heart", "brain", "stomach"], "science.body"),
 ("What do plants take in from the air to make their food?", "carbon dioxide", ["carbon dioxide", "oxygen", "nitrogen", "helium"], "science.plants"),
 ("Predict: you drop a crumpled paper ball and a flat sheet of paper from the same height. Which lands first, and why? How would you make it a fair test?", None, None, "science.enquiry"),
 ("Tell William about something you've made or built that you're proud of. What would you change next time?", None, None, "interview.speaking"),
]

# Provisional topic tiles for each lesson, in teaching order.
PLAN = [
 ("Lesson 1: The big check-up", "a fun check-up across maths and science, worked through together, so we know where to start",
  "maths.mental maths.fdp maths.algebra-two maths.angles science.forces science.materials science.living interview.speaking"),
 ("Lesson 2: Shape detectives", "shapes, angles and area, with the PhET Area Builder", "maths.polygons maths.triangles maths.angles maths.area reasoning.spatial"),
 ("Lesson 3: Forces in the pool and on the pitch", "forces through swimming and hockey, with PhET Forces and Motion", "science.forces science.weight science.enquiry maths.speed maths.mean"),
 ("Lesson 4: Fractions, decimals and percentages", "fractions, decimals and percentages, then a 10-minute sprint", "maths.fractions-of maths.equivalent maths.fdp maths.percentages maths.ordering"),
 ("Lesson 5: Primes, puzzles and speaking up", "factors, multiples and primes, and thinking aloud", "maths.primes maths.hcf-lcm maths.powers interview.thinking interview.speaking"),
 ("Lesson 6: Equations that balance", "equations with the PhET Equality Explorer, and checking answers", "maths.algebra-one maths.algebra-two maths.negatives maths.decimals maths.mental"),
 ("Lesson 7: Patterns and codes", "sequences, codes and spatial reasoning for the pre-test", "maths.sequences reasoning.codes reasoning.spatial maths.probability maths.charts"),
 ("Lesson 8: The science of music", "sound and light through the clarinet and piano, with PhET Waves Intro", "science.sound science.light science.electricity science.space science.enquiry"),
 ("Lesson 9: Ratio and a mixed paper", "ratio and proportion, then a 20-minute mixed paper", "maths.ratio maths.proportion maths.speed maths.time maths.place-value"),
 ("Lesson 10: Mock interview and review", "a mock interview, a writing taster and a look back", "interview.speaking interview.thinking english.writing science.living science.body"),
]

out = ["-- Re-plan ZiChen around topic tiles. Generated by zichen_topics.py.", "do $$", "declare v_id uuid; v_l uuid; v_a uuid;", "begin",
       "  select id into v_id from public.profiles where username = 'zichen';"]
# Tiles
for i, k in enumerate(ORDER, 1):
    sub, strand, title = TOPICS[k]
    d = ("Includes: " + "; ".join(detail[k])) if k in detail else None
    out.append(f"  insert into public.skills (student_id, subject, strand, title, detail, sort_order, topic_key) values (v_id, {esc(sub)}, {esc(strand)}, {esc(title)}, {esc(d) if d else 'null'}, {i}, {esc(k)}) on conflict (student_id, topic_key) where topic_key is not null do update set detail = excluded.detail, sort_order = excluded.sort_order;")
out.append("  delete from public.skills where student_id = v_id and topic_key is null;")
# Games now live in the arcade
out.append("  delete from public.assignments where student_id = v_id and kind = 'game';")
# Lessons: titles, aims, tiles
for n, (title, focus, keys) in enumerate(PLAN, 1):
    hw = ("Play Boss Level and Swim Splits in the arcade during your breaks. Every answer shows us what to work on." if n == 1
          else "Finish the practice questions, then play the arcade games in your breaks and chase your best scores.")
    out.append(f"  select id into v_l from public.lessons where student_id = v_id and title like 'Lesson {n}:%';")
    out.append(f"  update public.lessons set title = {esc(title)}, focus = {esc(focus)}, plan = null, homework = {esc(hw)} where id = v_l;")
    out.append("  delete from public.lesson_topics where lesson_id = v_l;")
    for p, k in enumerate(keys.split(), 1):
        out.append(f"  insert into public.lesson_topics (lesson_id, skill_id, position) select v_l, id, {p} from public.skills where student_id = v_id and topic_key = {esc(k)};")
# Tag existing questions
for title, keys in QTOPICS.items():
    ks = [full(k) for k in keys.split()]
    cases = " ".join(f"when 'q{i}' then {esc(k)}" for i, k in enumerate(ks, 1))
    out.append(f"""  update public.assignments set questions = (select jsonb_agg(q || jsonb_build_object('topic', case q->>'id' {cases} end) order by o) from jsonb_array_elements(questions) with ordinality as t(q, o))
    where student_id = v_id and title = {esc(title)};""")
# Lesson 1 check-up replaces Lesson 1 practice
qs, ans = [], {}
for i, (p, a, o, t) in enumerate(CHECK, 1):
    q = {"id": f"q{i}", "prompt": p, "type": "choice" if o else ("number" if a and _isnum(a) else "text"), "topic": t}
    if o: q["options"] = o
    qs.append(q)
    if a is not None: ans[f"q{i}"] = a
out.append("  select id into v_l from public.lessons where student_id = v_id and title like 'Lesson 1:%';")
out.append("  select id into v_a from public.assignments where student_id = v_id and lesson_id = v_l and kind = 'practice' order by created_at limit 1;")
instr = "We'll do this together in our first lesson. There's no timer and it isn't a test you can fail: it's how we find out what you already know, so lessons go on the things that help most. Have a go at every question, even if it's a guess, and say your thinking out loud."
out.append(f"""  update public.assignments set title = 'The big check-up', subject = 'Maths and science', instructions = {esc(instr)}, time_limit_seconds = null,
    questions = {esc(json.dumps(qs, ensure_ascii=False))}::jsonb, points = 30, status = 'set' where id = v_a;""")
out.append(f"  update public.assignment_keys set answers = {esc(json.dumps(ans, ensure_ascii=False))}::jsonb where assignment_id = v_a;")
out += ["end $$;"]
open("zichen_topics.sql", "w").write("\n".join(out))
print(len(CHECK), "check-up questions;", sum(1 for k in ORDER if k in detail), "tiles with goals")
