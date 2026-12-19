// Fit a visual to the question on screen: read the question's own numbers into the visual, so one visual serves
// every version (Steps, Core, Challenge) and every question of its kind. Each visual type has its own reader,
// because "two 50 m lengths took 31.4 s and 33.9 s" means different numbers to a place-value grid than to a bar.
type P = Record<string, unknown>;
export type QText = { prompt: string; options?: string[]; pic?: string };

/** What happens to a visual when the question changes. */
export type Fit = { params: P } | { params: null; reason: string } | { params: P; fixed: true };

type Qty = { v: number; unit: string; raw: string; at: number };
const WORDNUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, double: 2, half: 2, quarter: 4 };
const UNIT_RE = "(%|°|£|p\\b|pence|kg|g\\b|grams?|km|cm|mm|m\\b|metres?|ml|l\\b|litres?|N\\b|s\\b|secs?|seconds?|minutes?|mins?|hours?|h\\b|people|persons?|lengths?|laps?|sweets|beads|counters|buses|days?)";

function clean(t: string) {
  return t.replace(/\b\d{1,2}:\d{2}\b/g, " ").replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/[−–]/g, "-").replace(/ /g, " ");
}
const norm = (u: string) => {
  const x = u.toLowerCase().replace(/\.$/, "");
  if (/^(s|secs?|seconds?)$/.test(x)) return "s";
  if (/^(minutes?|mins?)$/.test(x)) return "min";
  if (/^(hours?|h)$/.test(x)) return "h";
  if (/^(m|metres?)$/.test(x)) return "m";
  if (/^(g|grams?)$/.test(x)) return "g";
  if (/^(l|litres?)$/.test(x)) return "l";
  if (/^(p|pence)$/.test(x)) return "p";
  if (/^(persons?|people)$/.test(x)) return "people";
  if (/^(lengths?|laps?)$/.test(x)) return "lengths";
  if (/^days?$/.test(x)) return "days";
  return u === "N" ? "N" : x;
};

/** Every number in the text with the unit written next to it (before for £, after otherwise). */
function quantities(text: string): Qty[] {
  const t = clean(text);
  const out: Qty[] = [];
  const re = new RegExp(`(£\\s*)?(-?\\d+(?:\\.\\d+)?)(?!\\s*\\/\\s*\\d)\\s*(?:${UNIT_RE})?`, "g");
  for (const m of t.matchAll(re)) {
    if (/\d\s*\/\s*$/.test(t.slice(0, m.index))) continue; // the bottom of a fraction
    const unit = m[1] ? "£" : m[3] ? norm(m[3]) : "";
    out.push({ v: Number(m[2]), unit, raw: m[2], at: m.index ?? 0 });
  }
  // "42, 38, 40 and 44 seconds": the unit at the end of a list belongs to every number in it.
  for (let i = out.length - 2; i >= 0; i--) {
    const between = t.slice(out[i].at + out[i].raw.length, out[i + 1].at);
    if (!out[i].unit && out[i + 1].unit && out[i + 1].unit !== "£" && /^\s*(,|and|,\s*and)\s*$/.test(between)) out[i].unit = out[i + 1].unit;
  }
  return out;
}
const fractions = (t: string) => [...clean(t).matchAll(/(\d+)\s*\/\s*(\d+)/g)].map((m) => ({ n: Number(m[1]), d: Number(m[2]), at: m.index ?? 0 }));
const lab = (n: number) => (n < 0 ? `−${(-n).toLocaleString("en-GB")}` : n.toLocaleString("en-GB"));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const toNum = (s: string) => {
  const x = clean(s).trim();
  const f = x.match(/^(\d+)\s*\/\s*(\d+)$/); if (f) return Number(f[1]) / Number(f[2]);
  const pc = x.match(/^(-?\d+(?:\.\d+)?)\s*%$/); if (pc) return Number(pc[1]) / 100;
  const n = Number(x); return Number.isNaN(n) ? null : n;
};

/** The numbers the question asks you to work with: those sharing the most common unit, so "two 50 m lengths took
 *  31.4 s and 33.9 s" gives 31.4 and 33.9, not 50. Counting words ("two", "four") are never operands. */
function operands(text: string): number[] {
  const qs = quantities(text);
  if (!qs.length) return [];
  const byUnit = new Map<string, Qty[]>();
  for (const q of qs) byUnit.set(q.unit, [...(byUnit.get(q.unit) ?? []), q]);
  const best = [...byUnit.values()].sort((a, b) => b.length - a.length || b[0].at - a[0].at)[0];
  return best.map((q) => q.v);
}
function words(text: string, n: number) {
  const m = clean(text).toLowerCase().match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b/);
  return m ? WORDNUM[m[1]] : n;
}
/** Evaluate the + and − terms of an expression like "48 + 37 × 2" (× and ÷ first), for adding visuals. */
function terms(text: string): number[] | null {
  const t = clean(text).replace(/(\d)\s*²/g, "$1^2");
  const m = t.match(/-?\d+(?:\.\d+)?(?:\^2)?(?:\s*[×x*÷]\s*\d+(?:\.\d+)?)*(?:\s*[+]\s*\d+(?:\.\d+)?(?:\^2)?(?:\s*[×x*÷]\s*\d+(?:\.\d+)?)*)+/);
  if (!m) return null;
  return m[0].split("+").map((part) => part.split(/[×x*÷]/).reduce((acc, s, i, all) => {
    const raw = s.trim(); const v = raw.endsWith("^2") ? Number(raw.slice(0, -2)) ** 2 : Number(raw);
    if (i === 0) return v;
    const op = part.slice(0, part.indexOf(all[i]) ).trim().slice(-1);
    return op === "÷" ? acc / v : acc * v;
  }, 0));
}
/** Seconds from "1 minute 40 seconds", "2 minutes 30 seconds", "80 s". */
function seconds(text: string): number | null {
  const t = clean(text);
  const m = t.match(/(\d+)\s*(?:minutes?|mins?)(?:\s*(?:and\s*)?(\d+)\s*(?:seconds?|secs?|s\b))?/i);
  if (m) return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0);
  return null;
}

/** Steps of a function machine from words ("double it and add 7", "take away 8, then multiply by 3") or symbols ("3 × □ + 4 = 25"). */
function machineSteps(text: string): { steps: string[]; output: string } | null {
  const t = clean(text);
  const eq = t.match(/(\d+)\s*[×x]\s*[□?x]\s*([+-])\s*(\d+)\s*=\s*(-?\d+)/) || t.match(/(\d+)\s*[x]\s*([+-])\s*(\d+)\s*=\s*(-?\d+)/i);
  if (eq) return { steps: [`× ${eq[1]}`, `${eq[2] === "-" ? "−" : "+"} ${eq[3]}`], output: eq[4] };
  const add = t.match(/[□?x]\s*([+-])\s*(\d+)\s*=\s*(-?\d+)/i);
  if (add) return { steps: [`${add[1] === "-" ? "−" : "+"} ${add[2]}`], output: add[3] };
  const mul = t.match(/(\d+)\s*[×x]\s*[□?]\s*=\s*(\d+)/);
  if (mul) return { steps: [`× ${mul[1]}`], output: mul[2] };
  const ops: { at: number; s: string }[] = [];
  const push = (re: RegExp, f: (m: RegExpMatchArray) => string) => { for (const m of t.matchAll(re)) ops.push({ at: m.index ?? 0, s: f(m) }); };
  push(/\b(?:add|plus)\s+(\d+)/gi, (m) => `+ ${m[1]}`);
  push(/\b(?:take away|subtract|minus)\s+(\d+)/gi, (m) => `− ${m[1]}`);
  push(/\b(?:multiply (?:it )?by|times)\s+(\d+)/gi, (m) => `× ${m[1]}`);
  push(/\bdivide (?:it )?by\s+(\d+)/gi, (m) => `÷ ${m[1]}`);
  push(/\bdouble\b/gi, () => "× 2");
  push(/\b(?:halve|half)\b/gi, () => "÷ 2");
  const out = t.match(/\b(?:get|gives?|makes?|equals?|is)\s+(-?\d+)\b(?![^.]*\b(?:get|gives?)\b)/i);
  if (!ops.length || !out) return null;
  return { steps: ops.sort((a, b) => a.at - b.at).map((o) => o.s), output: out[1] };
}

const FIXED = new Set(["note", "flow", "pic", "phet", "forces-labels"]);

/** Fit a visual (its kind and saved numbers) to a question. Visuals without numbers (notes, step boxes, PhET) stay as they are. */
export function fitVisual(kind: string, base: P, q: QText): Fit {
  const text = q.prompt ?? "";
  const all = `${text} ${(q.options ?? []).join(" ")}`;
  const out: P = { ...base };
  const none = (reason: string): Fit => ({ params: null, reason });
  if (kind === "pic") return q.pic ? { params: { ...base, spec: q.pic } } : { params: base, fixed: true };
  if (kind === "forces" && !Array.isArray(base.left) && !Array.isArray(base.right))
    return /fall|drop|parachute|air resistance|sheet/i.test(all) ? { params: base, fixed: true } : none("This version isn't about falling objects.");
  if (FIXED.has(kind)) return { params: base, fixed: true };
  const qs = quantities(text);
  const fr = fractions(text);
  switch (kind) {
    case "partition": {
      const ts = terms(text);
      if (!ts || ts.length < 2 || ts.some((x) => !Number.isInteger(x))) return none("No whole-number adding in this question.");
      return { params: { a: ts[0], b: ts[1] } };
    }
    case "nines": {
      const t = clean(text).match(/(10+)\s*-\s*(\d+)/);
      if (!t) return none("No take-away from 100, 1,000 or 10,000 in this question.");
      return { params: { start: Number(t[1]), sub: Number(t[2]) } };
    }
    case "placevalue": {
      const ops = operands(text);
      if (ops.length < 2) return none("This question doesn't add two or more numbers.");
      const dp = Math.max(...ops.map((n) => (String(n).split(".")[1] ?? "").length));
      return { params: { numbers: ops.map((n) => n.toFixed(dp)) } };
    }
    case "numberline": {
      const t = clean(text);
      const round = t.match(/round\s+(-?\d+(?:\.\d+)?)\s+to the nearest\s+(\d+)/i);
      const dp = t.match(/round\s+(-?\d+(?:\.\d+)?)\s+to one decimal place/i);
      if (round || dp) {
        const n = Number((round ?? dp)![1]), k = round ? Number(round[2]) : 0.1;
        const lo = Math.floor(n / k) * k, hi = lo + k;
        return { params: { start: lo, end: hi, step: k / 10, marks: [{ at: n, label: lab(n) }], find: [+lo.toFixed(2), +hi.toFixed(2)] } };
      }
      const back = t.match(/start at (-?\d+) and count back (\d+)/i);
      if (back) {
        const s = Number(back[1]); const lo = Math.min(s - Number(back[2]) - 2, -1);
        return { params: { start: lo, end: Math.max(s + 2, 2), step: 1, marks: [{ at: s, label: `start ${s}` }], vertical: base.vertical } };
      }
      if (q.options?.length && /largest|smallest|order|second/i.test(text)) {
        const vals = q.options.map((o) => ({ o, v: toNum(o) })).filter((x) => x.v != null) as { o: string; v: number }[];
        if (vals.length < 2) return none("The options aren't numbers.");
        const lo = Math.floor(Math.min(...vals.map((x) => x.v)) * 10) / 10, hi = Math.ceil(Math.max(...vals.map((x) => x.v)) * 10) / 10;
        const span = hi - lo || 0.1;
        return { params: { start: lo, end: lo + span, step: span <= 0.2 ? 0.01 : 0.1, marks: vals.map((x) => ({ at: x.v, label: x.o })) } };
      }
      const temps = qs.filter((x) => x.unit === "°" || /°C/.test(text)).map((x) => x.v);
      const ns = temps.length >= 2 ? temps : qs.map((x) => x.v);
      if (ns.length < 2 || !ns.some((n) => n < 0)) return none("No temperatures or negative numbers to put on the line.");
      const mn = Math.min(...ns.slice(0, 2), 0), mx = Math.max(...ns.slice(0, 2), 0);
      const lo = mx - mn <= 12 ? mn - 2 : Math.floor((mn - 2) / 5) * 5, hi = mx - mn <= 12 ? mx + 2 : Math.ceil((mx + 2) / 5) * 5;
      return { params: { start: lo, end: hi, step: hi - lo > 40 ? 5 : 1, marks: ns.slice(0, 2).map((n) => ({ at: n, label: `${lab(n)}°C` })), gap: ns.slice(0, 2), vertical: base.vertical } };
    }
    case "bar": {
      const t = clean(text);
      const ratio = t.match(/(\d+)\s*:\s*(\d+)/) || t.match(/(\d+)\s+\w+\s+(?:beads?\s+)?for every\s+(\d+)/i);
      const every = t.match(/for every\s+(\d+)\s+(\w+)\s+(?:beads?\s+)?there are\s+(\d+)/i) || t.match(/(\d+)\s+(\w+)\s+beads?\s+for every\s+(\d+)/i);
      if (/ratio|for every/i.test(t)) {
        const a = every ? Number(every[1]) : ratio ? Number(ratio[1]) : null, b = every ? Number(every[3]) : ratio ? Number(ratio[2]) : null;
        if (a == null || b == null) return none("Couldn't read the ratio.");
        const share = t.match(/share\s+£?(\d+)/i);
        const first = every ? t.match(new RegExp(`(?:there are|if there are)\\s+(\\d+)\\s+${every[2]}`, "i")) : null;
        return { params: { parts: a + b, groups: [a, b], shaded: b, ...(share ? { total: Number(share[1]) } : {}), ...(first ? { firstValue: Number(first[1]) } : {}), unit: share && /£/.test(t) ? "£" : "" } };
      }
      const money = qs.find((x) => x.unit === "£");
      const pc = qs.find((x) => x.unit === "%");
      if (fr.length) {
        const f = fr[0];
        const after = t.slice(f.at).match(/of a number is\s+(\d+)/i);
        const of = t.slice(f.at).match(/of\s+£?(\d+(?:\.\d+)?)\s*(kg|g|m|cm)?/i);
        if (after) return { params: { parts: f.d, shaded: f.n, shadedValue: Number(after[1]), unit: "" } };
        if (!of) return none("No amount to find the fraction of.");
        const toG = of[2] === "kg" && /in grams/i.test(t);
        return { params: { parts: f.d, shaded: f.n, total: Number(of[1]) * (toG ? 1000 : 1), unit: /£/.test(t.slice(f.at)) ? "£" : toG ? " g" : of[2] ? ` ${of[2]}` : "" } };
      }
      const quarter = t.match(/\b(half|a third|a quarter|a fifth|a tenth)\b/i);
      if ((pc || quarter) && money) {
        const [n, d] = pc ? [pc.v / gcd(pc.v, 100), 100 / gcd(pc.v, 100)] : ({ half: [1, 2], "a third": [1, 3], "a quarter": [1, 4], "a fifth": [1, 5], "a tenth": [1, 10] } as Record<string, number[]>)[quarter![1].toLowerCase()];
        if (d > 20) return none("Too many boxes for a bar model.");
        return { params: { parts: d, shaded: n, total: money.v, unit: "£" } };
      }
      return none("No fraction, percentage or ratio of an amount.");
    }
    case "hundred": {
      const pc = qs.find((x) => x.unit === "%");
      if (pc) return { params: { percent: pc.v } };
      const dec = clean(text).match(/\b0\.(\d{1,3})\b/);
      if (dec) return { params: { percent: Math.round(Number(`0.${dec[1]}`) * 1000) / 10 } };
      if (fr.length && fr[0].n < fr[0].d) return { params: { percent: Math.round((fr[0].n / fr[0].d) * 1000) / 10 } };
      return none("No percentage or hundredths here.");
    }
    case "wall": {
      if (!fr.length) return none("No fraction in this question.");
      if (!/simplif|lowest terms|equivalent/i.test(text) || /equivalent/i.test(text) && !/simplif/i.test(text) && gcd(fr[0].n, fr[0].d) === 1) return none("Nothing to simplify here.");
      const f = fr[0], g = gcd(f.n, f.d);
      if (f.d > 30) return none("Too many pieces for a fraction wall.");
      return { params: { num: f.n, den: f.d, group: g } };
    }
    case "venn": {
      if (!/simplif|lowest terms|highest common|HCF/i.test(text)) return none("Not a simplifying or HCF question.");
      const f = fr[0];
      if (f) return { params: { a: f.n, b: f.d } };
      const ns = operands(text).filter((n) => Number.isInteger(n) && n > 1);
      return ns.length >= 2 ? { params: { a: ns[0], b: ns[1] } } : none("No two numbers to compare factors of.");
    }
    case "twotrees":
    case "factortree": {
      if (!/prime|factor/i.test(text)) return none("Not a question about factors or primes.");
      if (/between/i.test(text)) return none("Counts primes in a range; a single factor tree doesn't fit.");
      const ns = [...qs.map((x) => x.v), ...(q.options ?? []).map((o) => toNum(o) ?? NaN)].filter((n) => Number.isInteger(n) && n > 3);
      return ns.length ? { params: { n: ns[0] } } : none("No whole number to break into factors.");
    }
    case "lists": {
      const ns = quantities(text).map((x) => x.v).filter((n) => Number.isInteger(n) && n > 1 && n <= 60);
      if (ns.length < 2) return none("No two repeating times or numbers.");
      const lcm = (x: number, y: number) => (x * y) / gcd(x, y);
      const three = ns.length >= 3 && /three|all/i.test(text);
      const l = three ? lcm(lcm(ns[0], ns[1]), ns[2]) : lcm(ns[0], ns[1]);
      const count = Math.min(Math.max(Math.ceil(l / Math.min(...ns.slice(0, three ? 3 : 2))) + 1, 6), 21);
      return { params: { a: ns[0], b: ns[1], ...(three ? { c: ns[2] } : {}), count } };
    }
    case "area": {
      const t = clean(text);
      const sq = t.match(/(\d+)\s*²/);
      const dims = [...t.matchAll(/(\d+)\s*(?:cm|m)?\s*(?:×|x|by)\s*(\d+)/gi)].map((m) => [Number(m[1]), Number(m[2])]);
      const split = (n: number) => (n > 10 && n < 100 ? [n - (n % 10), n % 10].filter(Boolean) : n >= 6 && n <= 9 ? [5, n - 5] : [n]);
      if (sq) { const n = Number(sq[1]); return { params: { w: n, h: n, splitW: split(n), splitH: split(n) } }; }
      if (!dims.length) return none("No lengths to draw.");
      const [w, h] = dims[0];
      if (/area model|times|×/.test(t) && !/cm|rectangle|L-shape/i.test(t)) return { params: { w, h, splitW: split(w), splitH: [h] } };
      const cut = /cut out/i.test(t) && dims[1] ? { w: dims[1][0], h: dims[1][1] } : undefined;
      const hole = /hole/i.test(t) && dims[2] ? { w: dims[2][0], h: dims[2][1] } : undefined;
      return { params: { w, h, ...(cut ? { cut } : {}), ...(hole ? { hole } : {}), ...(/perimeter/i.test(t) ? { perimeter: true } : {}) } };
    }
    case "split": {
      const angles = qs.filter((x) => x.unit === "°").map((x) => x.v);
      if (/straight line/i.test(text) && angles.length) return { params: { total: 180, unit: "°", parts: [angles[0], "?"] } };
      if (/triangle/i.test(text) && angles.length >= 2) return { params: { total: 180, unit: "°", parts: [angles[0], angles[1], "?"] } };
      if (/quadrilateral/i.test(text) && angles.length >= 3) return { params: { total: 360, unit: "°", parts: [...angles.slice(0, 3), "?"] } };
      return none("No angles that add to a total here.");
    }
    case "triangle": {
      const angles = qs.filter((x) => x.unit === "°").map((x) => x.v);
      if (/triangle/i.test(text) && angles.length >= 2) return { params: { a: angles[0], b: angles[1] } };
      return none("Not a triangle with two angles given.");
    }
    case "machine": {
      const m = machineSteps(text);
      return m ? { params: { input: "?", steps: m.steps, output: m.output } } : none("No steps to run backwards here.");
    }
    case "counters": {
      const t = clean(text);
      const c = (w: string) => Number(t.match(new RegExp(`(\\d+)\\s*${w}`, "i"))?.[1] ?? 0);
      const red = c("red"), blue = c("blue"), green = c("green");
      if (!red && !blue && !green) return none("No counters described.");
      return { params: { red, blue, green } };
    }
    case "alphabet": {
      const ws = [...clean(text).matchAll(/\b[A-Z]+\b/g)].map((m) => m[0]).filter((w) => !["I", "If"].includes(w));
      const nums = clean(text).match(/\b(\d+)(?:\s*-\s*(\d+))+\b/);
      if (nums) return { params: { shift: 0, numbers: nums[0].split("-").map(Number) } };
      if (/=\s*1\b/.test(text) || /letter numbers|place in the alphabet/i.test(text)) {
        const w = ws.filter((x) => x.length > 1 && !["A", "B", "Z"].includes(x)).pop() ?? ws.pop();
        return w ? { params: { shift: 0, word: w, sum: true } } : none("No word to turn into numbers.");
      }
      if (ws.length >= 3) return { params: { shift: (ws[1].charCodeAt(0) - ws[0].charCodeAt(0) + 26) % 26, word: ws[ws.length - 1] } };
      return none("No letter code here.");
    }
    case "forces": {
      const ms = [...clean(text).matchAll(/(\d+(?:\.\d+)?)\s*N\b/g)];
      const left: number[] = [], right: number[] = [];
      ms.forEach((m, i) => {
        const tail = clean(text).slice((m.index ?? 0) + m[0].length, ms[i + 1]?.index ?? text.length).toLowerCase();
        const l = tail.indexOf("left"), r = tail.indexOf("right");
        if (l >= 0 && (r < 0 || l < r)) left.push(Number(m[1])); else if (r >= 0) right.push(Number(m[1]));
      });
      if (!left.length && !right.length) return none("No pushes or pulls in newtons.");
      return { params: { left, right, unit: "N" } };
    }
    case "scale": return fitScale(text, qs) ?? none("No amounts to scale.");
    case "mean": {
      const ops = operands(text);
      if (ops.length >= 2) return { params: { numbers: ops, unit: qs.find((x) => x.v === ops[0])?.unit ?? "", mode: /mean|average/i.test(text) ? "mean" : "total" } };
      if (ops.length === 1) return { params: { total: ops[0], count: words(text, 2), unit: qs.find((x) => x.v === ops[0])?.unit ?? "", mode: "share" } };
      return none("No numbers to total or share.");
    }
    case "sequence": {
      const m = clean(text).match(/(-?\d+(?:\s*,\s*-?\d+){2,})/);
      if (!m) return none("No sequence in this question.");
      const nth = clean(text).match(/(\d+)(?:st|nd|rd|th) (?:number|term)/i);
      return { params: { terms: m[1].split(",").map((x) => Number(x.trim())), ...(nth ? { nth: Number(nth[1]) } : {}) } };
    }
    case "hundredths": return none("Unknown visual.");
    default: return { params: base, fixed: true };
  }
}

/** A two-row ratio table: what you know, and what you're asked. Recipes, speeds, weights, scaling. */
function fitScale(text: string, qs: Qty[]): Fit | null {
  const t = clean(text);
  const secs = seconds(t);
  // weight: mass × gravity
  const g = t.match(/(\d+(?:\.\d+)?)\s*N\/kg/);
  const kg = qs.find((x) => x.unit === "kg");
  if (/weigh|weight/i.test(t) && kg) return { params: { known: [1, Number(g?.[1] ?? 10)], ask: kg.v, left: "kg", right: "N", askSide: "left" } };
  // recipes and "for N people"
  const people = qs.filter((x) => x.unit === "people");
  const amt = qs.find((x) => ["g", "kg", "ml", "l", "£", "p"].includes(x.unit));
  if (people.length >= 2 && amt) return { params: { known: [people[0].v, amt.v], ask: people[1].v, left: "people", right: amt.unit, askSide: "left" } };
  // distance and time
  const dist = qs.filter((x) => x.unit === "m" || x.unit === "km");
  const time = secs != null ? [{ v: secs, unit: "s" }] : qs.filter((x) => x.unit === "s" || x.unit === "h" || x.unit === "min");
  const laps = t.match(/\b(\d+|two|three|four|five|six)\s+(?:lengths|laps)\b/i);
  if (laps && time.length && /per length|each (?:length|lap)|seconds per/i.test(t)) {
    const n = WORDNUM[laps[1].toLowerCase()] ?? Number(laps[1]);
    return { params: { known: [n, time[0].v], ask: 1, left: "lengths", right: time[0].unit, askSide: "left" } };
  }
  if (dist.length && time.length) {
    if (dist.length >= 2) return { params: { known: [dist[0].v, time[0].v], ask: dist[1].v, left: dist[0].unit, right: time[0].unit, askSide: "left" } };
    if (/speed|per second|m\/s|km\/h/i.test(t)) return { params: { known: [time[0].v, dist[0].v], ask: 1, left: time[0].unit, right: dist[0].unit, askSide: "left" } };
    if (time.length >= 2) return { params: { known: [time[0].v, dist[0].v], ask: time[1].v, left: time[0].unit, right: dist[0].unit, askSide: "left" } };
  }
  return null;
}
