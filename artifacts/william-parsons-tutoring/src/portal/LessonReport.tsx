// A lesson report William can share with his pupil as a PDF: an overview written from the answers (no AI, just the
// data), what went well, what to practise, a note from William, and every question with the answer and time.
// The preview and the PDF are the same HTML, so what he sees in the pop-up is what gets saved.
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import type { Assignment, LiveAnswer, LiveMark, LiveNote, LiveSession, Variant } from "./types";
import { topicTitle } from "./data";
import { lessonPoints, r1 } from "./Charts";
import { versionOf } from "./live";
import { btn, btnGhost } from "./ui";

type Item = { n: number; key: string; variant: Variant; prompt: string; topic: string; year: number | null; answer: string; correct: boolean | null; ms: number | null; note: string; tries: number; kind: "choice" | "number" | "text" | "widget" };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const secs = (ms: number | null) => (ms == null ? "" : ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`);
/** "a, b and c"; with semicolons when a name has its own commas ("sound; forces, friction and drag; and angles"). */
const listJoin = (xs: string[]) => {
  if (xs.length <= 1) return xs.join("");
  const semi = xs.some((x) => x.includes(",") || x.includes(" and "));
  return semi ? `${xs.slice(0, -1).join("; ")}; and ${xs[xs.length - 1]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
};

/** Everything the report says, worked out from the lesson's answers. */
function build(s: LiveSession, w: Assignment, log: LiveAnswer[], notes: LiveNote[]) {
  // Repeats of the same answer (pressing Submit again) count once; "tries" is how many different answers he gave.
  const last = new Map<string, LiveAnswer>();
  const seen = new Map<string, Set<string>>();
  // Time is when he first got it right (or his first answer), not a later repeat.
  const timeOf = new Map<string, number | null>();
  const gotRight = new Set<string>();
  for (const a of log) {
    if (gotRight.has(a.question_key)) continue;
    if (a.correct) { timeOf.set(a.question_key, a.ms); gotRight.add(a.question_key); }
    else if (!timeOf.has(a.question_key)) timeOf.set(a.question_key, a.ms);
  }
  for (const a of log) {
    last.set(a.question_key, a);
    const set = seen.get(a.question_key) ?? new Set<string>();
    set.add(a.answer.trim().toLowerCase().replace(/\s+/g, " "));
    seen.set(a.question_key, set);
  }
  const items: Item[] = [];
  w.questions.forEach((q, i) => {
    for (const variant of ["steps", "core", "challenge"] as Variant[]) {
      const key = variant === "core" ? q.id : `${q.id}.${variant}`;
      const a = last.get(key);
      if (!a) continue;
      const v = versionOf(q, variant) as { prompt: string; year?: number; type: "choice" | "number" | "text"; widget?: unknown };
      const note = notes.find((x) => x.question_key === key && x.shared && x.body.trim())?.body.trim() ?? "";
      items.push({ n: i + 1, key, variant, prompt: v.prompt, topic: q.topic ?? "", year: v.year ?? q.year ?? null, answer: a.answer, correct: a.correct, ms: timeOf.get(key) ?? a.ms, note, tries: seen.get(key)?.size ?? 1, kind: v.widget ? "widget" : v.type });
    }
  });
  const marked = items.filter((x) => x.correct != null);
  const right = marked.filter((x) => x.correct).length;
  const firstTime = marked.filter((x) => x.correct && x.tries === 1).length;
  const points = r1(marked.filter((x) => x.correct).reduce((t, x) => t + lessonPoints(x.year, x.kind, x.ms, x.tries === 1), 0));
  const challenges = marked.filter((x) => x.variant === "challenge");
  // Topics: strong = all right and under a minute on average; practise = anything wrong, or slow (over 90 s average).
  const by = new Map<string, { n: number; ok: number; ms: number }>();
  for (const x of marked) { const t = by.get(x.topic) ?? { n: 0, ok: 0, ms: 0 }; t.n++; if (x.correct) t.ok++; t.ms += x.ms ?? 0; by.set(x.topic, t); }
  const topics = [...by].map(([k, t]) => ({ k, title: topicTitle(k), n: t.n, ok: t.ok, avg: t.ms / t.n }));
  const strong = topics.filter((t) => t.ok === t.n && t.avg <= 60000).sort((a, b) => b.n - a.n || a.avg - b.avg).slice(0, 5);
  const practise = topics.filter((t) => t.ok < t.n || t.avg > 90000).sort((a, b) => a.ok / a.n - b.ok / b.n || b.avg - a.avg).slice(0, 4);
  const quickest = [...topics].filter((t) => t.ok === t.n).sort((a, b) => a.avg - b.avg).slice(0, 3);
  const mins = s.ended_at ? Math.round((new Date(s.ended_at).getTime() - new Date(s.created_at).getTime()) / 60000) : null;
  const reached = new Set(items.map((x) => x.n));
  const notReached = w.questions.length - reached.size;
  return { items, marked, right, firstTime, points, challenges, strong, practise, quickest, mins, notReached };
}

/** The overview paragraph, written to the pupil. */
function overviewFor(name: string, r: ReturnType<typeof build>) {
  const first = name.split(" ")[0];
  const bits: string[] = [];
  bits.push(`Well done, ${first}! In this lesson you answered ${r.marked.length} question${r.marked.length === 1 ? "" : "s"} and got ${r.right} right${r.firstTime < r.right ? `, ${r.firstTime} of them first time` : ""}.`);
  if (r.challenges.length) bits.push(`You took on ${r.challenges.length} Challenge question${r.challenges.length === 1 ? "" : "s"} and got ${r.challenges.filter((x) => x.correct).length} right.`);
  if (r.quickest.length) bits.push(`You were quickest on ${listJoin(r.quickest.map((t) => t.title.toLowerCase()))}.`);
  if (r.practise.length) bits.push(`Next time we'll practise ${listJoin(r.practise.map((t) => t.title.toLowerCase()))}.`);
  bits.push(`You earned ${r.points} points.`);
  return bits.join(" ");
}

export type ReportOptions = { overview: string; message: string; questions: boolean; tutorNotes: boolean };

function html(name: string, s: LiveSession, w: Assignment, r: ReturnType<typeof build>, o: ReportOptions, general: string) {
  const date = new Date(s.created_at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const chip = (x: Item) => {
    const label = x.variant === "steps" ? "Steps" : x.variant === "challenge" ? "Challenge" : "Core";
    const col = x.variant === "steps" ? "#e0f2fe;color:#0c4a6e" : x.variant === "challenge" ? "#fef3c7;color:#78350f" : "#e2e8f0;color:#1e293b";
    return `<span class="chip" style="background:${col}">${label}${x.year ? ` · Y${x.year}` : ""}</span>`;
  };
  const rows = r.items.map((x) => `<tr>
      <td class="n">${x.n}</td>
      <td><div>${esc(x.prompt.split("\n")[0])}</div><div class="sub">${chip(x)} ${esc(topicTitle(x.topic))}</div>${x.note ? `<div class="note">William: ${esc(x.note)}</div>` : ""}</td>
      <td class="ans">${esc(x.answer)}</td>
      <td class="mark ${x.correct === true ? "ok" : x.correct === false ? "no" : ""}">${x.correct === true ? "✓" : x.correct === false ? "✗" : "–"}</td>
      <td class="t">${secs(x.ms)}${x.tries > 1 ? `<div class="sub">${x.correct ? `right on try ${x.tries}` : `${x.tries} tries`}</div>` : ""}</td></tr>`).join("");
  const tiles = (list: { title: string; ok: number; n: number }[], cls: string, empty: string) => list.length
    ? `<ul class="tiles">${list.map((t) => `<li class="${cls}"><b>${esc(t.title)}</b><span>${t.ok}/${t.n} right</span></li>`).join("")}</ul>` : `<p class="muted">${empty}</p>`;
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>${esc(name)}: ${esc(w.title)}, ${esc(date)}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; margin: 0; font-size: 12.5px; line-height: 1.45; }
  .page { max-width: 760px; margin: 0 auto; padding: 24px; }
  header { border-bottom: 3px solid #1e3a5f; padding-bottom: 10px; margin-bottom: 14px; }
  header p { margin: 0; color: #475569; }
  h1 { font-size: 22px; margin: 2px 0 2px; color: #1e3a5f; }
  h2 { font-size: 14px; margin: 18px 0 6px; color: #1e3a5f; text-transform: uppercase; letter-spacing: .04em; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 12px 0; }
  .stats div { border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; background: #f8fafc; }
  .stats b { display: block; font-size: 20px; color: #1e3a5f; }
  .overview { font-size: 13.5px; background: #f1f5f9; border-left: 4px solid #1e3a5f; padding: 10px 12px; border-radius: 4px; white-space: pre-wrap; }
  .message { white-space: pre-wrap; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .tiles { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
  .tiles li { border-radius: 8px; padding: 6px 10px; display: flex; justify-content: space-between; gap: 8px; }
  .tiles li span { color: #475569; white-space: nowrap; }
  .good { background: #dcfce7; border: 1px solid #86efac; } .work { background: #fef3c7; border: 1px solid #fcd34d; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 11px; color: #64748b; font-weight: normal; border-bottom: 1px solid #cbd5e1; padding: 4px 6px; }
  td { border-bottom: 1px solid #e2e8f0; padding: 6px; vertical-align: top; }
  tr { break-inside: avoid; }
  td.n { color: #64748b; width: 26px; } td.ans { width: 22%; font-weight: bold; } td.t { width: 84px; color: #64748b; white-space: nowrap; }
  td.mark { width: 26px; text-align: center; font-weight: bold; } td.ok { color: #15803d; } td.no { color: #b91c1c; }
  .sub { margin-top: 2px; color: #64748b; font-size: 11px; } .chip { border-radius: 999px; padding: 0 6px; font-size: 10.5px; }
  .note { margin-top: 3px; font-size: 11.5px; color: #1e3a5f; background: #eff6ff; padding: 3px 6px; border-radius: 4px; white-space: pre-wrap; }
  .muted { color: #64748b; } footer { margin-top: 18px; color: #94a3b8; font-size: 10.5px; text-align: center; }
</style></head><body><div class="page">
<header><p>${esc(name)} · Lesson summary</p><h1>${esc(w.title)}</h1><p>${esc(date)}${r.mins != null ? ` · ${r.mins} minutes` : ""}</p></header>
<div class="stats"><div><b>${r.marked.length}</b>questions answered</div><div><b>${r.right}</b>right${r.firstTime < r.right ? ` (${r.firstTime} first time)` : ""}</div>${r.challenges.length ? `<div><b>${r.challenges.filter((x) => x.correct).length}/${r.challenges.length}</b>Challenge questions right</div>` : `<div><b>${r.mins ?? "–"}</b>minutes</div>`}<div><b>+${r.points}</b>points earned</div></div>
${o.overview.trim() ? `<div class="overview">${esc(o.overview.trim())}</div>` : ""}
<div class="cols"><div><h2>What went well</h2>${tiles(r.strong, "good", "Keep going: we'll find these next time.")}</div>
<div><h2>What to practise next</h2>${tiles(r.practise, "work", "Nothing tricky this time. Brilliant!")}</div></div>
${o.message.trim() ? `<h2>A note from William</h2><div class="message">${esc(o.message.trim())}</div>` : ""}
${o.tutorNotes && general.trim() ? `<h2>Lesson notes</h2><div class="message">${esc(general.trim())}</div>` : ""}
${o.questions ? `<h2>Every question</h2><table><thead><tr><th>Q</th><th>Question</th><th>Your answer</th><th></th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>
${r.notReached ? `<p class="muted">${r.notReached} more question${r.notReached === 1 ? "" : "s"} carry over to next time.</p>` : ""}` : ""}
<footer>William Parsons Tutoring · tutor.williamparsons.me</footer>
</div></body></html>`;
}

/** "Export PDF": a pop-up with the report, a couple of choices, and Save as PDF. */
export function ReportButton({ studentId, s, w, log, notes, general = "" }: { studentId: string; s: LiveSession; w: Assignment; log: LiveAnswer[]; notes: LiveNote[]; marks?: LiveMark[]; general?: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const r = useMemo(() => build(s, w, log, notes), [s, w, log, notes]);
  const [o, setO] = useState<ReportOptions>({ overview: "", message: "", questions: true, tutorNotes: false });
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    supabase.from("profiles").select("display_name").eq("id", studentId).maybeSingle().then(({ data }) => setName((data?.display_name as string | undefined) ?? "Your"));
  }, [studentId]);
  useEffect(() => { if (open && name) setO((x) => (x.overview ? x : { ...x, overview: overviewFor(name, r) })); }, [open, name, r]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const doc = name ? html(name, s, w, r, o, general) : "";
  const field = "mt-1 block w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:border-ring";
  return (
    <>
      <button type="button" className={btnGhost} onClick={() => setOpen(true)}>Export PDF</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/40 p-2 sm:p-6" role="dialog" aria-modal="true" aria-label="Lesson report preview">
          <div className="flex w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-background shadow-xl md:flex-row">
            <div className="w-full shrink-0 overflow-y-auto border-b border-border p-4 md:w-80 md:border-b-0 md:border-r">
              <h2 className="text-lg font-semibold">Lesson report</h2>
              <p className="text-sm text-muted-foreground">Written from his answers. Edit anything, then save it as a PDF to send him.</p>
              <label className="mt-3 block text-sm font-medium">Overview
                <textarea rows={6} className={field} value={o.overview} onChange={(e) => setO({ ...o, overview: e.target.value })} />
              </label>
              <button type="button" className="mt-1 min-h-[36px] text-xs underline" onClick={() => setO({ ...o, overview: overviewFor(name, r) })}>Rewrite from his answers</button>
              <label className="mt-3 block text-sm font-medium">A note from you (optional)
                <textarea rows={4} className={field} placeholder="Something to say to him: what you liked, what to try before next time…" value={o.message} onChange={(e) => setO({ ...o, message: e.target.value })} />
              </label>
              <label className="mt-3 flex min-h-[40px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={o.questions} onChange={(e) => setO({ ...o, questions: e.target.checked })} />Every question with his answer and time</label>
              <label className="flex min-h-[40px] items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={o.tutorNotes} onChange={(e) => setO({ ...o, tutorNotes: e.target.checked })} />
                <span>Your general lesson notes<span className="block text-xs text-muted-foreground">Off by default: they're written about him, for you.</span></span></label>
              <p className="mt-2 text-xs text-muted-foreground">Question notes you marked "Shared with him" appear under their question.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => frame.current?.contentWindow?.print()}>Save as PDF</button>
                <button type="button" className={btnGhost} onClick={() => setOpen(false)}>Close</button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">In the window that opens, choose "Save as PDF" as the printer.</p>
            </div>
            <div className="min-h-[60vh] flex-1 bg-slate-200 p-2 sm:p-4">
              <iframe ref={frame} title="Report preview" srcDoc={doc} className="h-full min-h-[60vh] w-full rounded bg-white shadow" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
