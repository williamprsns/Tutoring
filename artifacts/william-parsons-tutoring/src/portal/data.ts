// Starter content for the portal: PhET simulations to pick from, the 11+/pre-test skill map,
// and the paste format for questions copied from other platforms.
import type { Question, SkillStatus } from "./types";

export type Sim = { slug: string; title: string; subject: "maths" | "science"; blurb?: string; topics?: string[] };

/** PhET Interactive Simulations (University of Colorado Boulder, CC BY 4.0). HTML5 versions embed freely. */
export const PHET: Sim[] = [
  { slug: "area-builder", title: "Area Builder", subject: "maths", blurb: "Build shapes from squares on a grid and find their area and perimeter. Has a challenge mode.", topics: ["Area", "Perimeter"] },
  { slug: "area-model-multiplication", title: "Area Model Multiplication", subject: "maths", blurb: "Split a big multiplication, like 23 × 14, into smaller rectangles and add them up.", topics: ["Multiplication", "Area model"] },
  { slug: "arithmetic", title: "Arithmetic", subject: "maths", blurb: "A quick times-table and division game on a grid.", topics: ["Times tables", "Division"] },
  { slug: "build-a-fraction", title: "Build a Fraction", subject: "maths", blurb: "Drag pieces together to make the target fraction, level by level.", topics: ["Fractions", "Equivalent fractions"] },
  { slug: "fractions-intro", title: "Fractions: Intro", subject: "maths", blurb: "Pick a top and bottom number and watch it appear as pie slices, bars or a point on a number line.", topics: ["Fractions", "Number line"] },
  { slug: "equality-explorer", title: "Equality Explorer", subject: "maths", blurb: "A balance scale with objects and a mystery x. Keep it level to solve the equation.", topics: ["Equations", "Balancing"] },
  { slug: "ratio-and-proportion", title: "Ratio and Proportion", subject: "maths", blurb: "Move two hands to keep them in a ratio. The screen turns green when you've got it.", topics: ["Ratio", "Proportion"] },
  { slug: "graphing-lines", title: "Graphing Lines", subject: "maths", blurb: "Straight-line graphs and gradients.", topics: ["Graphs"] },
  { slug: "forces-and-motion-basics", title: "Forces and Motion: Basics", subject: "science", blurb: "A tug of war: add pullers on each side and see which way the cart goes.", topics: ["Forces", "Resultant force"] },
  { slug: "friction", title: "Friction", subject: "science", blurb: "Rub two books together and watch the particles heat up.", topics: ["Friction", "Particles"] },
  { slug: "balancing-act", title: "Balancing Act", subject: "science", blurb: "A seesaw: place weights at different distances and make it balance.", topics: ["Forces", "Moments"] },
  { slug: "density", title: "Density", subject: "science", blurb: "Drop blocks of different materials into water. Which float, and why?", topics: ["Density", "Mass and volume"] },
  { slug: "under-pressure", title: "Under Pressure", subject: "science", blurb: "Water tanks that show pressure growing the deeper you go.", topics: ["Pressure", "Liquids"] },
  { slug: "states-of-matter-basics", title: "States of Matter: Basics", subject: "science", blurb: "Heat and cool particles and watch a solid melt and boil.", topics: ["Solids, liquids, gases", "Particles"] },
  { slug: "circuit-construction-kit-dc", title: "Circuit Construction Kit: DC", subject: "science", blurb: "Build real circuits with batteries, bulbs, wires and switches.", topics: ["Circuits", "Electricity"] },
  { slug: "waves-intro", title: "Waves Intro", subject: "science", blurb: "Water, sound and light waves. Change how fast and how big they are.", topics: ["Sound", "Waves"] },
  { slug: "energy-skate-park-basics", title: "Energy Skate Park: Basics", subject: "science", blurb: "A skater on a ramp, with bars showing his energy changing as he moves.", topics: ["Energy"] },
  { slug: "gravity-and-orbits", title: "Gravity and Orbits", subject: "science", blurb: "The Sun, Earth and Moon. Switch gravity off and see what happens!", topics: ["Gravity", "Space"] },
  { slug: "geometric-optics-basics", title: "Geometric Optics: Basics", subject: "science", blurb: "A lens making an image, with the light rays shown.", topics: ["Light", "Lenses"] },
];

export const phetUrl = (slug: string) => `https://phet.colorado.edu/sims/html/${slug}/latest/${slug}_all.html?locale=en`;

/** The skill map a new pupil starts from: ISEB pre-test and Eton's second stage, in plain words. */
export const STARTER_SKILLS: { subject: string; strand: string; title: string }[] = [
  { subject: "Maths", strand: "Number", title: "Place value, rounding and negative numbers" },
  { subject: "Maths", strand: "Number", title: "Factors, multiples and primes" },
  { subject: "Maths", strand: "Number", title: "Mental and written calculation, showing working" },
  { subject: "Maths", strand: "Fractions", title: "Fractions, decimals and percentages" },
  { subject: "Maths", strand: "Fractions", title: "Ratio and proportion" },
  { subject: "Maths", strand: "Algebra", title: "Equations that balance, and checking answers" },
  { subject: "Maths", strand: "Algebra", title: "Sequences and simple formulae" },
  { subject: "Maths", strand: "Shape", title: "2D shapes, triangle types, regular and irregular polygons" },
  { subject: "Maths", strand: "Shape", title: "Area, perimeter and volume" },
  { subject: "Maths", strand: "Data", title: "Reading charts, averages and probability" },
  { subject: "Maths", strand: "Problem solving", title: "Multi-step word problems against the clock" },
  { subject: "Reasoning", strand: "Non-verbal", title: "Shapes, patterns and codes" },
  { subject: "Reasoning", strand: "Spatial", title: "Rotations, reflections, nets and cubes" },
  { subject: "Reasoning", strand: "Verbal", title: "Word links, codes and logic" },
  { subject: "Science", strand: "Physics", title: "Forces and motion" },
  { subject: "Science", strand: "Physics", title: "Sound, light and waves" },
  { subject: "Science", strand: "Physics", title: "Electricity and circuits" },
  { subject: "Science", strand: "Chemistry", title: "States of matter and changes of state" },
  { subject: "Science", strand: "Biology", title: "Living things, food chains and the human body" },
  { subject: "Science", strand: "Working scientifically", title: "Predictions with a reason, fair tests, conclusions" },
  { subject: "Interview", strand: "Speaking", title: "Talking about something I love for two minutes" },
  { subject: "Interview", strand: "Thinking aloud", title: "Explaining my thinking on a puzzle I haven't seen" },
  { subject: "Interview", strand: "Reading", title: "Discussing a book or article I've read" },
];

export const STATUS_LABEL: Record<SkillStatus, string> = {
  not_started: "Not started",
  learning: "Learning",
  secure: "Secure",
  mastered: "Mastered",
};
/**
 * Where he is on a topic, from his answers (games, marked work, live lessons):
 * Learning after his first answer; Secure at 80%+ over 10+ answers; Mastered at 90%+ over 20+ answers with 9 of his last 10 right.
 */
export function autoStatus(st: { answered: number; correct: number; recent_answered: number; recent_correct: number } | undefined): SkillStatus {
  if (!st || st.answered === 0) return "not_started";
  const pct = st.correct / st.answered;
  if (st.answered >= 20 && pct >= 0.9 && st.recent_answered >= 10 && st.recent_correct >= 9) return "mastered";
  if (st.answered >= 10 && pct >= 0.8) return "secure";
  return "learning";
}
export const AUTO_RULE = "Learning after his first answer; Secure at 80%+ over 10+ answers; Mastered at 90%+ over 20+ answers with 9 of his last 10 right.";
export const STATUS_ORDER: SkillStatus[] = ["not_started", "learning", "secure", "mastered"];
export const STATUS_VALUE: Record<SkillStatus, number> = { not_started: 0, learning: 1, secure: 2, mastered: 3 };

/**
 * Questions pasted from anywhere, one block per question:
 *   Q: What is 3/4 of 48?
 *   A: 36
 *   Q: Which number is prime? | 21 | 23 | 27
 *   A: 23
 * Options after "|" make a multiple-choice question; a numeric answer makes a number question.
 * "M: 2" on its own line sets the marks; "T: maths.fdp" sets the topic (see TOPICS). A question with no A: line is marked by the tutor.
 */
export function parseQuestions(text: string, defaultTopic?: string): { questions: Question[]; answers: Record<string, string>; errors: string[] } {
  const questions: Question[] = [];
  const answers: Record<string, string> = {};
  const errors: string[] = [];
  let current: Question | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(Q|A|M|T)\s*[:.)]\s*(.*)$/i);
    if (!m) {
      if (current) current.prompt += `\n${line}`;
      else errors.push(`"${line.slice(0, 40)}" isn't after a Q: line`);
      continue;
    }
    const tag = m[1].toUpperCase();
    const body = m[2];
    if (tag === "Q") {
      const [prompt, ...opts] = body.split("|").map((p) => p.trim());
      current = { id: `q${questions.length + 1}`, prompt, type: opts.length ? "choice" : "text", ...(opts.length ? { options: opts } : {}), ...(defaultTopic ? { topic: defaultTopic } : {}) };
      questions.push(current);
    } else if (!current) {
      errors.push(`An ${tag}: line comes before any question`);
    } else if (tag === "A") {
      answers[current.id] = body.trim();
      if (current.type !== "choice" && /^-?[\d,]*\.?\d+$/.test(body.trim())) current.type = "number";
      if (current.type === "choice" && current.options && !current.options.includes(body.trim())) errors.push(`${current.id}: the answer "${body.trim()}" isn't one of its options`);
    } else if (tag === "T") {
      current.topic = body.trim();
    } else {
      const n = Number(body);
      if (Number.isFinite(n) && n > 0) current.marks = n;
    }
  }
  return { questions, answers, errors };
}

export const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short" });

/** datetime-local value (London wall clock) <-> ISO */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour") === "24" ? "00" : g("hour")}:${g("minute")}`;
}
export function fromLocalInput(v: string): string {
  // Interpret as London time, whatever the browser's zone is.
  const [date, time] = v.split("T");
  const guess = new Date(`${date}T${time}:00Z`);
  const shown = toLocalInput(guess.toISOString());
  const diff = new Date(`${shown}:00Z`).getTime() - guess.getTime();
  return new Date(guess.getTime() - diff).toISOString();
}

// ---------- Topic catalogue ----------
// Every question (games, practice sets, tests) is tagged with one of these keys, so performance
// can be broken down by topic. Each pupil's topic tiles (the skills table) use the same keys.
export type TopicDef = { key: string; subject: "Maths" | "Science" | "Reasoning" | "Interview" | "English"; strand: string; title: string; game?: string };

export const TOPICS: TopicDef[] = [
  { key: "maths.mental", subject: "Maths", strand: "Number", title: "Mental arithmetic", game: "swim-splits" },
  { key: "maths.place-value", subject: "Maths", strand: "Number", title: "Place value and rounding", game: "swim-splits" },
  { key: "maths.decimals", subject: "Maths", strand: "Number", title: "Decimals", game: "swim-splits" },
  { key: "maths.negatives", subject: "Maths", strand: "Number", title: "Negative numbers" },
  { key: "maths.primes", subject: "Maths", strand: "Number", title: "Prime numbers", game: "prime-time" },
  { key: "maths.hcf-lcm", subject: "Maths", strand: "Number", title: "Factors, multiples, HCF and LCM", game: "prime-time" },
  { key: "maths.powers", subject: "Maths", strand: "Number", title: "Squares, cubes and powers", game: "prime-time" },
  { key: "maths.fractions-of", subject: "Maths", strand: "Fractions", title: "Fractions of amounts", game: "fraction-cricket" },
  { key: "maths.equivalent", subject: "Maths", strand: "Fractions", title: "Equivalent fractions and simplifying", game: "fraction-cricket" },
  { key: "maths.fdp", subject: "Maths", strand: "Fractions", title: "Fractions, decimals and percentages", game: "fraction-cricket" },
  { key: "maths.percentages", subject: "Maths", strand: "Fractions", title: "Percentages of amounts", game: "fraction-cricket" },
  { key: "maths.ordering", subject: "Maths", strand: "Fractions", title: "Ordering numbers", game: "fraction-cricket" },
  { key: "maths.ratio", subject: "Maths", strand: "Ratio", title: "Ratio: sharing and simplifying", game: "recipe-relay" },
  { key: "maths.proportion", subject: "Maths", strand: "Ratio", title: "Proportion, scaling and best buys", game: "recipe-relay" },
  { key: "maths.algebra-one", subject: "Maths", strand: "Algebra", title: "One-step equations", game: "balance-scales" },
  { key: "maths.algebra-two", subject: "Maths", strand: "Algebra", title: "Two-step equations and word puzzles", game: "balance-scales" },
  { key: "maths.sequences", subject: "Maths", strand: "Algebra", title: "Sequences and patterns", game: "pattern-breaker" },
  { key: "maths.polygons", subject: "Maths", strand: "Geometry", title: "Polygons and their properties", game: "polygon-hunter" },
  { key: "maths.triangles", subject: "Maths", strand: "Geometry", title: "Types of triangle", game: "triangle-trek" },
  { key: "maths.angles", subject: "Maths", strand: "Geometry", title: "Angles", game: "polygon-hunter" },
  { key: "maths.area", subject: "Maths", strand: "Geometry", title: "Area and perimeter", game: "polygon-hunter" },
  { key: "maths.time", subject: "Maths", strand: "Measures", title: "Time and units", game: "swim-splits" },
  { key: "maths.speed", subject: "Maths", strand: "Measures", title: "Speed, distance and time", game: "swim-splits" },
  { key: "maths.mean", subject: "Maths", strand: "Data", title: "Averages", game: "swim-splits" },
  { key: "maths.charts", subject: "Maths", strand: "Data", title: "Charts and tables" },
  { key: "maths.probability", subject: "Maths", strand: "Data", title: "Probability" },
  { key: "reasoning.codes", subject: "Reasoning", strand: "Verbal", title: "Letter codes and word logic", game: "letter-leap" },
  { key: "reasoning.spatial", subject: "Reasoning", strand: "Non-verbal", title: "Shapes, nets and rotations", game: "shape-shifter" },
  { key: "science.forces", subject: "Science", strand: "Physics", title: "Forces, friction and drag", game: "hockey-forces" },
  { key: "science.weight", subject: "Science", strand: "Physics", title: "Mass, weight and gravity", game: "hockey-forces" },
  { key: "science.sound", subject: "Science", strand: "Physics", title: "Sound", game: "pitch-perfect" },
  { key: "science.light", subject: "Science", strand: "Physics", title: "Light and shadows", game: "separation-station" },
  { key: "science.electricity", subject: "Science", strand: "Physics", title: "Electricity and circuits" },
  { key: "science.space", subject: "Science", strand: "Physics", title: "Earth, Sun and Moon" },
  { key: "science.materials", subject: "Science", strand: "Chemistry", title: "States of matter" },
  { key: "science.mixtures", subject: "Science", strand: "Chemistry", title: "Mixtures, dissolving and separating", game: "separation-station" },
  { key: "science.living", subject: "Science", strand: "Biology", title: "Living things and food chains" },
  { key: "science.body", subject: "Science", strand: "Biology", title: "The human body" },
  { key: "science.plants", subject: "Science", strand: "Biology", title: "Plants" },
  { key: "science.enquiry", subject: "Science", strand: "Working scientifically", title: "Predictions, fair tests and conclusions" },
  { key: "interview.speaking", subject: "Interview", strand: "Speaking", title: "Talking about my interests" },
  { key: "interview.thinking", subject: "Interview", strand: "Speaking", title: "Thinking aloud on a new problem" },
  { key: "english.writing", subject: "English", strand: "Writing", title: "Creative writing and punctuation" },
];
/** Default school years for each catalogue topic (English national curriculum, Years 4-8). Each tile can change its own. */
export const TOPIC_YEARS: Record<string, number[]> = {"maths.mental": [5, 6, 7, 8],
   "maths.place-value": [5, 6],
   "maths.decimals": [5, 6],
   "maths.negatives": [6, 7],
   "maths.primes": [5, 6],
   "maths.hcf-lcm": [6, 7],
   "maths.powers": [5, 6, 7],
   "maths.fractions-of": [5, 6],
   "maths.equivalent": [5, 6],
   "maths.fdp": [6, 7],
   "maths.percentages": [6, 7],
   "maths.ordering": [5, 6],
   "maths.ratio": [6, 7],
   "maths.proportion": [6, 7],
   "maths.algebra-one": [6, 7],
   "maths.algebra-two": [7, 8],
   "maths.sequences": [6, 7],
   "maths.polygons": [5, 6],
   "maths.triangles": [5, 6],
   "maths.angles": [5, 6, 7],
   "maths.area": [5, 6, 7],
   "maths.time": [4, 5],
   "maths.speed": [7, 8],
   "maths.mean": [6, 7],
   "maths.charts": [5, 6],
   "maths.probability": [7, 8],
   "reasoning.codes": [5, 6],
   "reasoning.spatial": [5, 6],
   "science.forces": [5, 7],
   "science.weight": [5, 7],
   "science.sound": [4, 7],
   "science.light": [6, 7],
   "science.electricity": [6, 7],
   "science.space": [5, 7],
   "science.materials": [4, 7],
   "science.mixtures": [5, 7],
   "science.living": [4, 6],
   "science.body": [6, 7],
   "science.plants": [5, 7],
   "science.enquiry": [5, 6, 7, 8],
   "interview.speaking": [5, 6],
   "interview.thinking": [5, 6],
   "english.writing": [5, 6, 7, 8]};
export const topicByKey = new Map(TOPICS.map((t) => [t.key, t]));
export const topicTitle = (key?: string | null) => (key ? topicByKey.get(key)?.title ?? key : "Untagged");

export type ArcadeGame = { slug: string; title: string; emoji: string; topics: string; blurb?: string; tint?: string };
export const ARCADE: ArcadeGame[] = [
  { slug: "swim-splits", title: "Swim Splits", emoji: "🏊", topics: "Mental maths, rounding, decimals, time, averages, speed", blurb: "Add up split times, find averages and speeds, and do quick mental maths, all at swimming pace.", tint: "bg-sky-100" },
  { slug: "polygon-hunter", title: "Polygon Hunter", emoji: "🔺", topics: "Shapes, triangles, angles, area", blurb: "Name shapes, sort triangles, find missing angles and work out areas, with a picture for most questions.", tint: "bg-rose-100" },
  { slug: "triangle-trek", title: "Triangle Trek", emoji: "📐", topics: "Types of triangle, isosceles angles", blurb: "Name triangles from their angles, find missing isosceles angles, and catch the triangles with two answers.", tint: "bg-green-100" },
  { slug: "letter-leap", title: "Letter Leap", emoji: "🔤", topics: "Letter positions and codes", blurb: "Letter positions at speed: M is 13, count back from Z, backwards alphabets and letter codes.", tint: "bg-violet-100" },
  { slug: "separation-station", title: "Separation Station", emoji: "🧪", topics: "Separating mixtures, light and materials", blurb: "Filter, evaporate, magnet or sieve? And is it transparent, translucent or opaque?", tint: "bg-sky-100" },
  { slug: "shape-shifter", title: "Shape Shifter", emoji: "🧊", topics: "Non-verbal reasoning", blurb: "Shape sequences, turning arrows, symmetry, dice and painted cubes, like the ISEB non-verbal reasoning puzzles.", tint: "bg-amber-100" },
  { slug: "fraction-cricket", title: "Fraction Cricket", emoji: "🏏", topics: "Fractions, decimals, percentages", blurb: "Score runs with fractions, decimals and percentages. Every right answer is a run.", tint: "bg-emerald-100" },
  { slug: "prime-time", title: "Prime Time", emoji: "⏱️", topics: "Primes, HCF, LCM, squares", blurb: "Is it prime? Count the primes in a range, fill in factor trees, and find common factors and multiples.", tint: "bg-amber-100" },
  { slug: "balance-scales", title: "Balance Scales", emoji: "⚖️", topics: "Equations", blurb: "Solve equations and \"I think of a number\" puzzles by keeping both sides equal.", tint: "bg-violet-100" },
  { slug: "recipe-relay", title: "Recipe Relay", emoji: "🍪", topics: "Ratio and proportion", blurb: "Share in a ratio, scale recipes up and down, and find the best buy.", tint: "bg-orange-100" },
  { slug: "pattern-breaker", title: "Pattern Breaker", emoji: "🧩", topics: "Sequences and codes", blurb: "Crack number sequences and letter codes, like the ISEB reasoning questions.", tint: "bg-fuchsia-100" },
  { slug: "hockey-forces", title: "Hockey Forces", emoji: "🏑", topics: "Forces and weight", blurb: "Work out which way the puck goes: resultant forces, weight, and balanced forces.", tint: "bg-lime-100" },
  { slug: "pitch-perfect", title: "Pitch Perfect", emoji: "🎵", topics: "Sound", blurb: "How far away is the thunder? Sound, speed and frequency questions.", tint: "bg-indigo-100" },
  { slug: "boss-level", title: "Boss Level", emoji: "👑", topics: "Everything, mixed up", blurb: "Everything from the other thirteen games, mixed up. 30 right answers in 30 minutes to reach the castle.", tint: "bg-yellow-100" },
];
/**
 * Exactly which topics each game practises. Taken from the question makers in public/games/generators.js
 * (TutorQuestionSets plus its topic table), so the tags match what the game saves for each answer.
 * scripts/check-game-topics.mjs fails if the two ever drift apart.
 */
export const GAME_TOPICS: Record<string, string[]> = {
  "swim-splits": ["maths.decimals", "maths.time", "maths.mean", "maths.speed", "maths.place-value", "maths.mental"],
  "polygon-hunter": ["maths.polygons", "maths.triangles", "maths.angles", "maths.area"],
  "triangle-trek": ["maths.triangles", "maths.angles"],
  "shape-shifter": ["reasoning.spatial"],
  "letter-leap": ["reasoning.codes"],
  "separation-station": ["science.mixtures", "science.light"],
  "hockey-forces": ["science.forces", "science.weight"],
  "fraction-cricket": ["maths.fractions-of", "maths.equivalent", "maths.fdp", "maths.percentages", "maths.ordering"],
  "prime-time": ["maths.primes", "maths.hcf-lcm", "maths.powers"],
  "balance-scales": ["maths.algebra-one", "maths.algebra-two"],
  "pattern-breaker": ["maths.sequences", "reasoning.codes"],
  "pitch-perfect": ["science.sound"],
  "recipe-relay": ["maths.ratio", "maths.proportion"],
};
GAME_TOPICS["boss-level"] = [...new Set(Object.values(GAME_TOPICS).flat())];
/** The topics a game practises, as catalogue entries (subject, strand, title). */
export const gameTopics = (slug: string) => (GAME_TOPICS[slug] ?? []).map((k) => topicByKey.get(k)).filter((t): t is TopicDef => !!t);

/** Link to a game. `back` is where its "Back to my dashboard" goes; preview games save nothing. */
export const gameUrl = (slug: string, opts: { back?: string; preview?: boolean } = {}) => {
  const q = new URLSearchParams();
  if (opts.back) q.set("back", opts.back);
  if (opts.preview) q.set("preview", "1");
  const qs = q.toString();
  return `/games/${slug}/index.html${qs ? `?${qs}` : ""}`;
};

/** Subjects William can teach, by stage (from his resources pages, plus the 11+ extras). A pupil's own list is picked from these in Profile. */
export const SUBJECTS_BY_STAGE: { stage: string; subjects: string[] }[] = [
  { stage: "11+ and ISEB Pre-Tests", subjects: ["Maths", "English", "Science", "Reasoning", "Geography", "History", "Interview"] },
  { stage: "13+ Common Entrance", subjects: ["Maths", "English", "Science", "French", "Latin", "Geography", "History", "Interview"] },
  { stage: "GCSE", subjects: ["Maths", "English", "Biology", "Chemistry", "Physics", "Economics", "Geography", "History"] },
  { stage: "A-Level", subjects: ["Mathematics", "Further Mathematics", "Physics", "Economics", "TMUA"] },
];
export const ALL_SUBJECTS = [...new Set(SUBJECTS_BY_STAGE.flatMap((s) => s.subjects))];

/** The order subjects appear everywhere: the core 11+ subjects first. */
export const SUBJECT_ORDER = ["Maths", "Science", "Reasoning", "Interview", "English"];
export const bySubject = (a: string, b: string) => {
  const i = (x: string) => { const n = SUBJECT_ORDER.indexOf(x); return n < 0 ? 99 : n; };
  return i(a) - i(b) || a.localeCompare(b);
};

/** Accuracy colour: green 80%+, amber 50-79%, red under 50%, grey with fewer than 3 answers. */
export function ragOf(correct: number, answered: number): "green" | "amber" | "red" | "none" {
  if (answered < 3) return "none";
  const p = correct / answered;
  return p >= 0.8 ? "green" : p >= 0.5 ? "amber" : "red";
}
export const RAG_CLASS: Record<"green" | "amber" | "red" | "none", string> = {
  green: "bg-emerald-50 border-emerald-300 text-emerald-900",
  amber: "bg-amber-50 border-amber-300 text-amber-900",
  red: "bg-red-50 border-red-300 text-red-900",
  none: "bg-card border-border",
};
