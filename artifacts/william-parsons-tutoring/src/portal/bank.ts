// The question bank: questions are written once (with answers, tutor-only) and picked into work.
import { supabase } from "./supabase";
import { topicByKey } from "./data";
import type { Question, QVersion } from "./types";

export type BankVersion = QVersion & { answer?: string };
export type BankQuestion = {
  id: string; subject: string; topic_key: string | null; years: number[]; year_core: number | null; iseb_core: boolean; type: "choice" | "number" | "text";
  prompt: string; options: string[]; answer: string; hints: string[]; pic: string | null; pen: boolean;
  steps: BankVersion | null; challenge: BankVersion | null; source_id: string | null; organic: boolean;
  games: string[]; origin: string | null; widget?: import("./types").Widget | null; archived: boolean; created_at: string; updated_at: string;
};
export type Source = { id: string; name: string };

export const TYPE_LABEL: Record<BankQuestion["type"], string> = { choice: "Multiple choice", number: "Number answer", text: "Written answer" };

/** Points for finishing: harder years are worth more. A question counts at its core version's year (or its lowest year tag): Year 5 is 5 points, Year 8 is 10. */
const YEAR_POINTS: Record<number, number> = { 3: 3, 4: 4, 5: 5, 6: 6, 7: 8, 8: 10, 9: 12 };
export const coreYear = (q: Pick<BankQuestion, "years" | "year_core">) => q.year_core ?? (q.years.length ? Math.min(...q.years) : null);
export const pointsFor = (q: Pick<BankQuestion, "years" | "year_core">) => YEAR_POINTS[coreYear(q) ?? 5] ?? 5;
export const pointsForSet = (qs: Pick<BankQuestion, "years" | "year_core">[]) => qs.reduce((n, q) => n + pointsFor(q), 0);

export type BankFilters = { text: string; subject: string; year: number | null; iseb: boolean; type: string; source: string; topic: string };
export const NO_FILTERS: BankFilters = { text: "", subject: "", year: null, iseb: false, type: "", source: "", topic: "" };

/** Smart search: an ID (Q12, q0012, 12) finds that question; otherwise every word must appear in the prompt, topic, answer or origin. */
export function matches(q: BankQuestion, f: BankFilters, sources: Source[]): boolean {
  if (q.archived) return false;
  if (f.subject && q.subject !== f.subject) return false;
  if (f.year && !q.years.includes(f.year)) return false;
  if (f.iseb && !isebAny(q)) return false;
  if (f.type && q.type !== f.type) return false;
  if (f.topic && q.topic_key !== f.topic) return false;
  if (f.source === "organic" && !q.organic) return false;
  if (f.source && f.source !== "organic" && q.source_id !== f.source) return false;
  const t = f.text.trim().toLowerCase();
  if (!t) return true;
  const id = t.match(/^q?0*(\d+)$/);
  if (id) return Number(q.id.slice(1)) === Number(id[1]);
  const hay = [q.id, q.prompt, q.answer, q.origin ?? "", topicByKey.get(q.topic_key ?? "")?.title ?? "", sources.find((s) => s.id === q.source_id)?.name ?? "", q.options.join(" ")].join(" ").toLowerCase();
  return t.split(/\s+/).every((w) => hay.includes(w));
}

/** Does any version (Core, Steps or Challenge) carry the ISEB Pre-Test label? */
export const isebAny = (q: Pick<BankQuestion, "iseb_core" | "steps" | "challenge">) => q.iseb_core || !!q.steps?.iseb || !!q.challenge?.iseb;

export async function loadBank() {
  const [q, s, v] = await Promise.all([
    supabase.from("bank_questions").select("*").eq("archived", false).order("id"),
    supabase.from("question_sources").select("id, name").order("name"),
    supabase.from("bank_question_visuals").select("question_id, visual_id, sort_order").order("sort_order"),
  ]);
  const links: Record<string, string[]> = {};
  for (const r of (v.data as { question_id: string; visual_id: string }[] | null) ?? []) (links[r.question_id] ??= []).push(r.visual_id);
  return { questions: (q.data as BankQuestion[] | null) ?? [], sources: (s.data as Source[] | null) ?? [], links, error: q.error?.message ?? null };
}

/** Turn picked bank questions into an assignment's questions (q1, q2…), its answer key, and visual links. */
export function toAssignment(picked: BankQuestion[], links: Record<string, string[]>) {
  const questions: Question[] = [];
  const answers: Record<string, string> = {};
  const visuals: { question_id: string; visual_id: string; sort_order: number }[] = [];
  const strip = (v: BankVersion | null): QVersion | undefined => {
    if (!v) return undefined;
    const { answer: _a, ...rest } = v;
    return rest;
  };
  picked.forEach((b, i) => {
    const id = `q${i + 1}`;
    questions.push({
      id, prompt: b.prompt, type: b.type, ...(b.type === "choice" ? { options: b.options } : {}), ...(b.widget ? { widget: b.widget } : {}), topic: b.topic_key ?? undefined,
      hints: b.hints.length ? b.hints : undefined, pic: b.pic ?? undefined, pen: b.pen, marks: 1, bank_id: b.id, year: b.year_core ?? undefined, iseb: b.iseb_core || undefined,
      steps: strip(b.steps), challenge: strip(b.challenge),
    } as Question);
    if (b.answer) answers[id] = b.answer;
    if (b.steps?.answer) answers[`${id}.steps`] = b.steps.answer;
    if (b.challenge?.answer) answers[`${id}.challenge`] = b.challenge.answer;
    (links[b.id] ?? []).forEach((visual_id, k) => visuals.push({ question_id: id, visual_id, sort_order: k }));
  });
  return { questions, answers, visuals };
}
