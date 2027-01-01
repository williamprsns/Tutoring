// William edits a question pack (homework or practice): reword, change answers and hints, reorder, take out, add.
// Every save first keeps the old questions and answers in assignment_versions, so any edit can be undone.
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, Question } from "./types";
import { topicTitle } from "./data";
import { btn, btnGhost, card, ErrorNote, input, label, Loading, Shell } from "./ui";

type Version = { id: string; questions: Question[]; answers: Record<string, string> | null; note: string | null; saved_at: string };

const ANSWER_HELP: Record<string, string> = {
  tree: "Primes smallest first, with × between them, e.g. 2 × 2 × 3",
  sort: "Group: item, item; Group: item (groups in the order shown, items A to Z)",
  match: "Group: item, item; Group: item (groups in the order shown, items A to Z; an item can be in several groups)",
  order: "The steps in the right order, with → between them",
  boxes: "One number per box, separated by commas, e.g. 8, 6",
  fill: "prediction; word, word, word (in gap order)",
};

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function PackEditor({ studentId, assignmentId }: { studentId: string; assignmentId: string }) {
  const [w, setW] = useState<Assignment | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [out, setOut] = useState<Question[]>([]);
  const [tries, setTries] = useState(0);
  const [versions, setVersions] = useState<Version[]>([]);
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<"" | "saving" | "saved">("");
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const [a, k, t, v] = await Promise.all([
      supabase.from("assignments").select("*").eq("id", assignmentId).maybeSingle(),
      supabase.from("assignment_keys").select("answers").eq("assignment_id", assignmentId).maybeSingle(),
      supabase.from("attempts").select("id", { count: "exact", head: true }).eq("assignment_id", assignmentId),
      supabase.from("assignment_versions").select("*").eq("assignment_id", assignmentId).order("saved_at", { ascending: false }).limit(10),
    ]);
    const asg = a.data as Assignment | null;
    setW(asg); setQs(asg?.questions ?? []); setAns((k.data?.answers as Record<string, string>) ?? {});
    setTries(t.count ?? 0); setVersions((v.data as Version[] | null) ?? []); setOut([]); setDirty(false);
  }
  useEffect(() => { void load(); }, [assignmentId]);

  const edit = (i: number, patch: Partial<Question>) => { setQs((l) => l.map((q, j) => (j === i ? { ...q, ...patch } : q))); setDirty(true); setState(""); };
  const setAnswer = (id: string, v: string) => { setAns((m) => ({ ...m, [id]: v })); setDirty(true); setState(""); };
  const move = (i: number, d: -1 | 1) => { setQs((l) => { const n = [...l]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; }); setDirty(true); };
  const takeOut = (i: number) => { setOut((o) => [...o, qs[i]]); setQs((l) => l.filter((_, j) => j !== i)); setDirty(true); };
  const putBack = (q: Question) => { setOut((o) => o.filter((x) => x.id !== q.id)); setQs((l) => [...l, q]); setDirty(true); };

  function add(type: Question["type"]) {
    const used = new Set([...qs, ...out].map((q) => q.id));
    let n = qs.length + out.length + 1; while (used.has(`n${n}`)) n++;
    setQs((l) => [...l, { id: `n${n}`, type, prompt: "", hints: ["", "", ""], ...(type === "choice" ? { options: ["", "", "", ""] } : {}), marks: 1 }]);
    setDirty(true);
  }

  async function snapshot(note: string) {
    const [{ data: cur }, { data: key }] = await Promise.all([
      supabase.from("assignments").select("questions").eq("id", assignmentId).maybeSingle(),
      supabase.from("assignment_keys").select("answers").eq("assignment_id", assignmentId).maybeSingle(),
    ]);
    return supabase.from("assignment_versions").insert({ assignment_id: assignmentId, questions: cur?.questions ?? [], answers: key?.answers ?? null, note });
  }

  async function write(list: Question[], answers: Record<string, string>, note: string) {
    setErr(null); setState("saving");
    const s = await snapshot(note);
    if (s.error) { setState(""); setErr(`Not saved: couldn't keep a copy of the old version (${s.error.message}).`); return; }
    const a = await supabase.from("assignments").update({ title: w?.title?.trim() || "Questions", questions: list, points: list.reduce((t, q) => t + (q.marks ?? 1), 0) }).eq("id", assignmentId);
    const k = await supabase.from("assignment_keys").update({ answers }).eq("assignment_id", assignmentId);
    if (a.error || k.error) { setState(""); setErr(`Not saved: ${(a.error ?? k.error)?.message}`); return; }
    await supabase.from("homework_items").update({ title: w?.title?.trim() || "Questions" }).eq("ref", assignmentId);
    await load(); setState("saved");
  }

  async function save() {
    const bad = qs.findIndex((q) => !q.prompt.trim() || (q.type === "choice" && (q.options ?? []).filter((o) => o.trim()).length < 2));
    if (bad >= 0) { setErr(`Question ${bad + 1} needs ${qs[bad].prompt.trim() ? "at least two options" : "some words"}.`); return; }
    const list = qs.map((q) => ({
      ...q, prompt: q.prompt.trim(),
      hints: (q.hints ?? []).map((h) => h.trim()).filter(Boolean),
      ...(q.options ? { options: q.options.map((o) => o.trim()).filter(Boolean) } : {}),
    }));
    // Keep the answers (and Steps/Challenge answers) of the questions still in the pack.
    const keep = new Set(list.map((q) => q.id));
    const answers = Object.fromEntries(Object.entries(ans).filter(([k, v]) => keep.has(k.split(".")[0]) && v.trim()).map(([k, v]) => [k, v.trim()]));
    await write(list, answers, out.length ? `Took out: ${out.map((q) => q.prompt.slice(0, 40)).join(" | ")}` : "Edited");
  }

  async function restore(v: Version) {
    await write(v.questions, v.answers ?? {}, `Before going back to the version from ${when(v.saved_at)}`);
  }

  if (!w) return <Shell title="Edit questions"><Loading /></Shell>;
  const back = { href: `/tutor/${studentId}`, label: "Back" };
  return (
    <Shell title={`Edit: ${w.title}`} back={back}>
      <p className="text-sm text-muted-foreground">Change the wording, answers and hints, move questions up or down, take some out or add new ones, then press Save. The old version is kept each time, so you can always go back.</p>
      <label className={`${label} mt-3`}>Title he sees<input className={input} value={w.title} onChange={(e) => { setW({ ...w, title: e.target.value }); setDirty(true); }} /></label>
      {tries > 0 && <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">He's already started this ({tries} {tries === 1 ? "go" : "goes"}). His old answers stay, but they'll be marked against the new answers.</p>}

      <ol className="mt-4 space-y-3">
        {qs.map((q, i) => {
          const kind = q.widget?.kind;
          return (
            <li key={q.id} className={card}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">Q{i + 1}</span>
                <span className="text-xs text-muted-foreground">{[q.label, q.topic && topicTitle(q.topic), kind ? `${kind} answer` : q.type === "choice" ? "multiple choice" : q.type === "number" ? "number" : "words"].filter(Boolean).join(" · ")}</span>
                <span className="ml-auto flex gap-1">
                  <button type="button" className="h-9 w-9 rounded-md border border-border disabled:opacity-30" disabled={i === 0} aria-label={`Move question ${i + 1} up`} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className="h-9 w-9 rounded-md border border-border disabled:opacity-30" disabled={i === qs.length - 1} aria-label={`Move question ${i + 1} down`} onClick={() => move(i, 1)}>↓</button>
                  <button type="button" className="min-h-[36px] px-2 text-xs text-red-700 underline" onClick={() => takeOut(i)}>Take out</button>
                </span>
              </div>
              <label className={`${label} mt-2`}>Question<textarea rows={2} className={`${input} py-2`} value={q.prompt} onChange={(e) => edit(i, { prompt: e.target.value })} /></label>
              {kind === "tree" && q.widget?.kind === "tree" && (
                <label className={`${label} mt-2`}>Number to break into primes
                  <input inputMode="numeric" className={`${input} w-32`} value={q.widget.root} onChange={(e) => edit(i, { widget: { kind: "tree", root: Number(e.target.value.replace(/\D/g, "")) || 0 } })} />
                </label>
              )}
              {q.type === "choice" && !kind && (
                <fieldset className="mt-2"><legend className="text-sm">Options</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(q.options ?? []).map((o, j) => (
                      <input key={j} aria-label={`Option ${j + 1}`} className={input} value={o} onChange={(e) => edit(i, { options: (q.options ?? []).map((x, k) => (k === j ? e.target.value : x)) })} />
                    ))}
                  </div>
                </fieldset>
              )}
              <label className={`${label} mt-2`}>Answer{q.type === "choice" && !kind ? " (type the right option exactly)" : ""}
                <input className={input} value={ans[q.id] ?? ""} onChange={(e) => setAnswer(q.id, e.target.value)} placeholder="Leave blank to mark it yourself" />
                {kind && ANSWER_HELP[kind] && <span className="mt-1 block text-xs text-muted-foreground">{ANSWER_HELP[kind]}</span>}
              </label>
              {(kind === "sort" || kind === "match" || kind === "order" || kind === "fill") && <p className="mt-1 text-xs text-muted-foreground">To change the items he sorts or orders, ask Claude.</p>}
              <fieldset className="mt-2"><legend className="text-sm">Hints (general first, nearly the answer last)</legend>
                <div className="grid gap-2">
                  {[0, 1, 2].map((j) => (
                    <input key={j} aria-label={`Hint ${j + 1}`} className={input} value={(q.hints ?? [])[j] ?? ""}
                      onChange={(e) => { const h = [...(q.hints ?? [])]; while (h.length < 3) h.push(""); h[j] = e.target.value; edit(i, { hints: h }); }} />
                  ))}
                </div>
              </fieldset>
              <label className="mt-2 flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={!!q.pen} onChange={(e) => edit(i, { pen: e.target.checked })} /> Pen and paper allowed</label>
            </li>
          );
        })}
      </ol>
      {!qs.length && <p className="mt-3 text-sm text-muted-foreground">No questions left. Add one, or put one back.</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={() => add("number")}>+ Number question</button>
        <button type="button" className={btnGhost} onClick={() => add("text")}>+ Words question</button>
        <button type="button" className={btnGhost} onClick={() => add("choice")}>+ Multiple choice</button>
      </div>

      {out.length > 0 && (
        <section className={`${card} mt-4`} aria-label="Taken out">
          <p className="text-sm font-medium">Taken out (gone when you save, but kept in the history)</p>
          <ul className="mt-2 space-y-1">
            {out.map((q) => (
              <li key={q.id} className="flex items-center gap-2 text-sm"><span className="flex-1">{q.prompt}</span>
                <button type="button" className="min-h-[36px] text-xs underline" onClick={() => putBack(q)}>↩ Put back</button></li>
            ))}
          </ul>
        </section>
      )}

      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center gap-3 border-t border-border bg-background py-3">
        <button type="button" className={btn} disabled={!dirty || state === "saving"} onClick={() => void save()}>{state === "saving" ? "Saving…" : "Save changes"}</button>
        {dirty && <button type="button" className={btnGhost} onClick={() => void load()}>Undo my changes</button>}
        {state === "saved" && !dirty && <span className="text-sm text-emerald-700" role="status">✓ Saved. He sees it straight away.</span>}
        <Link href={`/tutor/${studentId}/as/task/${assignmentId}`} className="text-sm underline">See it as he will</Link>
      </div>
      <ErrorNote text={err} />

      {versions.length > 0 && (
        <details className="mt-6">
          <summary className="min-h-[44px] cursor-pointer text-sm font-medium">Earlier versions ({versions.length})</summary>
          <ul className="mt-2 space-y-2">
            {versions.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="flex-1">{when(v.saved_at)}: {v.questions.length} questions{v.note ? ` · ${v.note}` : ""}</span>
                <button type="button" className={`${btnGhost} min-h-[36px] px-3 text-xs`} disabled={state === "saving"} onClick={() => void restore(v)}>Go back to this</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Shell>
  );
}
