# Builds the SQL that adds the lesson-plan warm-ups and exit checks for ZiChen's Lessons 2-5
# (overnight run 11 Dec 2026). Additive only: inserts two practice sets per lesson if they are not
# already there, and adds missing topic tiles to lesson_topics. Never updates or deletes anything.
# Run: python3 zichen_plan_l2_5.py > zichen_plan_l2_5.sql
import json, re

def esc(s): return "'" + str(s).replace("'", "''") + "'"

# (prompt, answer, options or None, topic)
LESSONS = {
 "bed22bac-5d06-4499-9e00-565c2bd2656a": dict(n=2, start="2026-12-16T15:00:00Z",
  warm=[("1000 − 458", "542", None, "maths.mental"),
        ("What is 3/4 of 48?", "36", None, "maths.fractions-of"),
        ("Round 5,649 to the nearest hundred.", "5600", None, "maths.place-value"),
        ("x + 23 = 61. What is x?", "38", None, "maths.algebra-one"),
        ("A box is pushed 45 N to the right and 20 N to the left. What is the size of the resultant force, in N?", "25", None, "science.forces")],
  exit=[("Two angles of a triangle are 90° and 34°. What is the third angle, in degrees?", "56", None, "maths.angles"),
        ("What do the interior angles of a pentagon add up to, in degrees?", "540", None, "maths.polygons"),
        ("A rectangle has an area of 48 cm² and one side of 6 cm. What is its perimeter, in cm?", "28", None, "maths.area")],
  add_tiles=["interview.thinking"]),
 "d61b852c-bfad-4ffb-866c-f4bba0c7b3fe": dict(n=3, start="2026-12-19T15:00:00Z",
  warm=[("The interior angles of a quadrilateral add up to how many degrees?", "360", None, "maths.angles"),
        ("Area of a rectangle 7 cm by 6 cm, in cm²?", "42", None, "maths.area"),
        ("A triangle with all three sides different lengths is…", "scalene", ["equilateral", "isosceles", "scalene", "right-angled"], "maths.triangles"),
        ("What is 20% of 70?", "14", None, "maths.percentages"),
        ("Find the mean of 31, 33, 35 and 37.", "34", None, "maths.mean")],
  exit=[("What is the weight of a 55 kg swimmer on Earth (10 N/kg), in N?", "550", None, "science.weight"),
        ("A swimmer swims 50 m in 25 s. What is her speed in metres per second?", "2", None, "maths.speed"),
        ("A hockey ball rolls along the grass and stops. Which force stopped it?", "friction", ["gravity", "friction", "upthrust", "magnetism"], "science.forces")],
  add_tiles=["interview.thinking"]),
 "7d91d489-ac69-40c7-8541-3dd52a2f620f": dict(n=4, start="2026-12-22T10:00:00Z",
  warm=[("What is the weight of a 6 kg bag on Earth (10 N/kg), in N?", "60", None, "science.weight"),
        ("What do the interior angles of a hexagon add up to, in degrees?", "720", None, "maths.polygons"),
        ("A swimmer covers 100 m in 50 s. Speed in metres per second?", "2", None, "maths.speed"),
        ("What is 2/3 of 36?", "24", None, "maths.fractions-of"),
        ("Simplify 12/16.", "3/4", None, "maths.equivalent")],
  exit=[("Write 3/20 as a percentage (just the number).", "15", None, "maths.fdp"),
        ("Which is smallest?", "3/8", ["0.4", "3/8", "42%", "2/5"], "maths.ordering"),
        ("A £45 cricket bat has 20% off. New price in pounds?", "36", None, "maths.percentages")],
  add_tiles=["interview.thinking"]),
 "884b6449-5820-41fa-9fb9-dbd19fb5ac48": dict(n=5, start="2026-12-28T10:00:00Z",
  warm=[("What is 3/5 of 40?", "24", None, "maths.fractions-of"),
        ("Write 0.45 as a percentage (just the number).", "45", None, "maths.fdp"),
        ("Two angles of a triangle are 72° and 55°. What is the third, in degrees?", "53", None, "maths.angles"),
        ("Find the mean of 12, 15, 18 and 23.", "17", None, "maths.mean"),
        ("A swimmer pushes forward with 80 N and the water resistance is 80 N. Her speed is…", "staying the same", ["increasing", "staying the same", "decreasing"], "science.forces")],
  exit=[("Is 91 prime?", "not prime", ["prime", "not prime"], "maths.primes"),
        ("What is the highest common factor of 42 and 56?", "14", None, "maths.hcf-lcm"),
        ("What is 2⁵?", "32", None, "maths.powers")],
  add_tiles=[]),
}
STUDENT = "866c1e68-aa63-4c45-abff-99944dc36226"
SOURCE = "Lesson plan (Dec 2026), written for ZiChen"
TOPICS_TS = "../../artifacts/william-parsons-tutoring/src/portal/data.ts"

def qjson(qs):
    out, ans = [], {}
    for i, (p, a, opts, t) in enumerate(qs, 1):
        qid = f"q{i}"
        typ = "choice" if opts else ("number" if re.fullmatch(r"-?[\d,]*\.?\d+", a) else "text")
        q = {"id": qid, "type": typ, "topic": t, "prompt": p}
        if opts:
            assert a in opts, (p, a)
            q["options"] = opts
        out.append(q); ans[qid] = a
    return out, ans

def check_topics():
    import os
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), TOPICS_TS)
    keys = set(re.findall(r'key: "([a-z.\-]+)"', open(path).read()))
    for L in LESSONS.values():
        for q in L["warm"] + L["exit"]:
            assert q[3] in keys, q[3]
        for t in L["add_tiles"]:
            assert t in keys, t

def sql():
    check_topics()
    out = ["-- Lesson plan warm-ups and exit checks for Lessons 2-5, plus missing tiles. Additive only.", "begin;"]
    for lid, L in LESSONS.items():
        for kind, title, qs, instr, pts, due in [
            ("warm", f"Lesson {L['n']} warm-up", L["warm"], "Five quick questions from earlier lessons. Answer from memory, no notes. It's fine to get some wrong: that's how remembering gets stronger.", 5, L["start"]),
            ("exit", f"Lesson {L['n']} exit check", L["exit"], "Three questions on today's lesson. Show your working on paper.", 5, L["start"])]:
            qj, ans = qjson(qs)
            subj = "Maths" if all(q[3].startswith("maths.") for q in qs) else "Mixed"
            out.append(f"""with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select {esc(STUDENT)}, 'practice', {esc(subj)}, {esc(title)}, {esc(instr)}, {esc(json.dumps(qj, ensure_ascii=False))}::jsonb, {esc(SOURCE)},
         timestamptz {esc(due)} + interval '{'10 minutes' if kind == 'warm' else '60 minutes'}', 'set', {esc(lid)}, {pts}
  where not exists (select 1 from public.assignments where lesson_id = {esc(lid)} and title = {esc(title)})
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, {esc(json.dumps(ans, ensure_ascii=False))}::jsonb from a;""")
        for t in L["add_tiles"]:
            out.append(f"""insert into public.lesson_topics (lesson_id, skill_id, position)
select {esc(lid)}, s.id, coalesce((select max(position) from public.lesson_topics where lesson_id = {esc(lid)}), 0) + 1
from public.skills s where s.student_id = {esc(STUDENT)} and s.topic_key = {esc(t)}
  and not exists (select 1 from public.lesson_topics lt where lt.lesson_id = {esc(lid)} and lt.skill_id = s.id);""")
    out.append("commit;")
    return "\n".join(out)

if __name__ == "__main__":
    print(sql())
