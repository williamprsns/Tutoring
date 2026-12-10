// Starter content for the portal: PhET simulations to pick from, the 11+/pre-test skill map,
// and the paste format for questions copied from other platforms.
import type { Question, SkillStatus } from "./types";

export type Sim = { slug: string; title: string; subject: "maths" | "science" };

/** PhET Interactive Simulations (University of Colorado Boulder, CC BY 4.0). HTML5 versions embed freely. */
export const PHET: Sim[] = [
  { slug: "area-builder", title: "Area Builder", subject: "maths" },
  { slug: "area-model-multiplication", title: "Area Model Multiplication", subject: "maths" },
  { slug: "arithmetic", title: "Arithmetic", subject: "maths" },
  { slug: "build-a-fraction", title: "Build a Fraction", subject: "maths" },
  { slug: "fractions-intro", title: "Fractions: Intro", subject: "maths" },
  { slug: "equality-explorer", title: "Equality Explorer", subject: "maths" },
  { slug: "ratio-and-proportion", title: "Ratio and Proportion", subject: "maths" },
  { slug: "graphing-lines", title: "Graphing Lines", subject: "maths" },
  { slug: "forces-and-motion-basics", title: "Forces and Motion: Basics", subject: "science" },
  { slug: "friction", title: "Friction", subject: "science" },
  { slug: "balancing-act", title: "Balancing Act", subject: "science" },
  { slug: "density", title: "Density", subject: "science" },
  { slug: "under-pressure", title: "Under Pressure", subject: "science" },
  { slug: "states-of-matter-basics", title: "States of Matter: Basics", subject: "science" },
  { slug: "circuit-construction-kit-dc", title: "Circuit Construction Kit: DC", subject: "science" },
  { slug: "waves-intro", title: "Waves Intro", subject: "science" },
  { slug: "energy-skate-park-basics", title: "Energy Skate Park: Basics", subject: "science" },
  { slug: "gravity-and-orbits", title: "Gravity and Orbits", subject: "science" },
  { slug: "geometric-optics-basics", title: "Geometric Optics: Basics", subject: "science" },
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
export const STATUS_ORDER: SkillStatus[] = ["not_started", "learning", "secure", "mastered"];
export const STATUS_VALUE: Record<SkillStatus, number> = { not_started: 0, learning: 1, secure: 2, mastered: 3 };

/**
 * Questions pasted from anywhere, one block per question:
 *   Q: What is 3/4 of 48?
 *   A: 36
 *   Q: Which number is prime? | 21 | 23 | 27
 *   A: 23
 * Options after "|" make a multiple-choice question; a numeric answer makes a number question.
 * "M: 2" on its own line sets the marks. A question with no A: line is marked by the tutor.
 */
export function parseQuestions(text: string): { questions: Question[]; answers: Record<string, string>; errors: string[] } {
  const questions: Question[] = [];
  const answers: Record<string, string> = {};
  const errors: string[] = [];
  let current: Question | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(Q|A|M)\s*[:.)]\s*(.*)$/i);
    if (!m) {
      if (current) current.prompt += `\n${line}`;
      else errors.push(`"${line.slice(0, 40)}" isn't after a Q: line`);
      continue;
    }
    const tag = m[1].toUpperCase();
    const body = m[2];
    if (tag === "Q") {
      const [prompt, ...opts] = body.split("|").map((p) => p.trim());
      current = { id: `q${questions.length + 1}`, prompt, type: opts.length ? "choice" : "text", ...(opts.length ? { options: opts } : {}) };
      questions.push(current);
    } else if (!current) {
      errors.push(`An ${tag}: line comes before any question`);
    } else if (tag === "A") {
      answers[current.id] = body.trim();
      if (current.type !== "choice" && /^-?[\d,]*\.?\d+$/.test(body.trim())) current.type = "number";
      if (current.type === "choice" && current.options && !current.options.includes(body.trim())) errors.push(`${current.id}: the answer "${body.trim()}" isn't one of its options`);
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
