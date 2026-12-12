import { useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { supabase } from "./supabase";
import type { VisualRow } from "./types";
import { btn, btnGhost, card, ErrorNote, input, label, Loading, Shell } from "./ui";
import { ALL_SUBJECTS, ARCADE, GAME_TOPICS, TOPIC_YEARS, TOPICS, topicByKey } from "./data";
import { ISEB_CLASS, VersionYears, YEAR_CLASS } from "./Insights";
import { Maths } from "./Maths";
import { Pic } from "./Pic";
import { Visual } from "./Visual";
import { coreYear, loadBank, matches, NO_FILTERS, pointsFor, TYPE_LABEL, type BankFilters, type BankQuestion, type BankVersion, type Source } from "./bank";

const select = "block min-h-[44px] w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20";
const chip = (on: boolean) => `min-h-[36px] whitespace-nowrap rounded-full border px-3 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-ring"}`;

/** The question bank page: create questions at the top, then find any question with one-tap filters or a search. */
export function QuestionBankPage() {
  // ?topic=maths.angles (from a topic tile) opens the bank filtered to that topic.
  const topicFromUrl = new URLSearchParams(useSearch()).get("topic") ?? "";
  const [data, setData] = useState<Awaited<ReturnType<typeof loadBank>> | null>(null);
  const [visuals, setVisuals] = useState<VisualRow[]>([]);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const reload = async () => setData(await loadBank());
  useEffect(() => {
    void reload();
    supabase.from("visuals").select("*").order("title").then(({ data: v }) => setVisuals((v as VisualRow[] | null) ?? []));
  }, []);
  if (!data) return <Shell title="Question bank" back={{ href: "/tutor", label: "Pupils" }}><Loading /></Shell>;
  return (
    <Shell title="Question bank" back={{ href: "/tutor", label: "Pupils" }}>
      <p className="mb-3 text-sm text-muted-foreground">Write a question once, then pick it into any pupil's work. Answers stay with you.</p>
      {!creating && <button type="button" className={btn} onClick={() => { setCreating(true); setSaved(null); }}>+ Create a question</button>}
      {saved && !creating && <p className="mt-2 text-sm text-emerald-800" role="status">Saved as {saved}. It's shown below; clear the search to see them all.</p>}
      {creating && (
        <QuestionForm sources={data.sources} visuals={visuals} links={data.links}
          onCancel={() => setCreating(false)} onSaved={async (id) => { setCreating(false); setSaved(id); await reload(); }} />
      )}
      <div className="mt-6">
        <BankBrowser key={saved ?? "all"} focusId={saved ?? undefined} initialTopic={saved ? "" : topicFromUrl} data={data} visuals={visuals} mode="manage" editing={editing} setEditing={setEditing} reload={reload} />
      </div>
    </Shell>
  );
}

/** Filters, search and the list. In "pick" mode each question gets a tick for setting work. */
export function BankBrowser({ data, visuals, mode, picked = [], onPick, editing, setEditing, reload, subjects, focusId, initialTopic }: {
  data: Awaited<ReturnType<typeof loadBank>>; visuals: VisualRow[]; mode: "manage" | "pick";
  picked?: string[]; onPick?: (q: BankQuestion) => void; editing?: string | null; setEditing?: (id: string | null) => void;
  reload?: () => Promise<void>; subjects?: string[]; focusId?: string; initialTopic?: string;
}) {
  const [f, setF] = useState<BankFilters>({ ...NO_FILTERS, text: focusId ?? "", subject: subjects?.length === 1 ? subjects[0] : "", topic: initialTopic ?? "" });
  const [limit, setLimit] = useState(30);
  const subjectsHere = useMemo(() => [...new Set(data.questions.map((q) => q.subject))].filter((s) => !subjects || subjects.includes(s)), [data, subjects]);
  const topics = useMemo(() => TOPICS.filter((t) => (!f.subject || t.subject === f.subject) && data.questions.some((q) => q.topic_key === t.key)), [data, f.subject]);
  const list = data.questions.filter((q) => (!subjects || subjects.includes(q.subject)) && matches(q, f, data.sources));
  const set = (patch: Partial<BankFilters>) => { setF({ ...f, ...patch }); setLimit(30); };
  const anyFilter = f.text || (f.subject && subjectsHere.length > 1) || f.year || f.iseb || f.type || f.source || f.topic;
  return (
    <section aria-label="Find questions">
      <label className="block">
        <span className="sr-only">Search questions</span>
        <input type="search" className={input} placeholder="Search words, a topic, or an ID like Q12" value={f.text} onChange={(e) => set({ text: e.target.value })} />
      </label>
      <div className="mt-3 space-y-2" role="group" aria-label="Filters">
        {subjectsHere.length > 1 && (
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            <button type="button" className={chip(!f.subject)} onClick={() => set({ subject: "", topic: "" })}>All subjects</button>
            {subjectsHere.map((s) => <button key={s} type="button" className={chip(f.subject === s)} aria-pressed={f.subject === s} onClick={() => set({ subject: f.subject === s ? "" : s, topic: "" })}>{s}</button>)}
          </div>
        )}
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {YEARS.map((y) => (
            <button key={y} type="button" aria-pressed={f.year === y} onClick={() => set({ year: f.year === y ? null : y })}
              className={`min-h-[36px] shrink-0 rounded-full border px-3 text-sm font-medium ${f.year === y ? `${YEAR_CLASS[y]} ring-2 ring-primary/40` : "border-border bg-card text-muted-foreground"}`}>Y{y}</button>
          ))}
          <button type="button" aria-pressed={f.iseb} onClick={() => set({ iseb: !f.iseb })} title="Likely in the ISEB Pre-Test"
            className={`min-h-[36px] shrink-0 rounded-full border px-3 text-sm font-medium ${f.iseb ? `${ISEB_CLASS} ring-2 ring-primary/40` : "border-border bg-card text-muted-foreground"}`}>ISEB</button>
          <span className="mx-1 w-px shrink-0 self-stretch bg-border" aria-hidden />
          {(["choice", "number", "text"] as const).map((t) => <button key={t} type="button" className={`${chip(f.type === t)} shrink-0`} aria-pressed={f.type === t} onClick={() => set({ type: f.type === t ? "" : t })}>{TYPE_LABEL[t]}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="Topic" className={select} value={f.topic} onChange={(e) => set({ topic: e.target.value })}>
            <option value="">Any topic</option>
            {topics.map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}
          </select>
          <select aria-label="Source" className={select} value={f.source} onChange={(e) => set({ source: e.target.value })}>
            <option value="">Any source</option>
            <option value="organic">Made up by me</option>
            {data.sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="flex items-center justify-between text-sm">
          {anyFilter ? <button type="button" className="min-h-[36px] text-primary underline" onClick={() => set({ ...NO_FILTERS, subject: subjects?.length === 1 ? subjects[0] : "" })}>Clear filters</button> : <span />}
          <span className="text-muted-foreground" aria-live="polite">{list.length} question{list.length === 1 ? "" : "s"}</span>
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {list.slice(0, limit).map((q) => (
          <li key={q.id}>
            {mode === "manage" && editing === q.id ? (
              <QuestionForm question={q} sources={data.sources} visuals={visuals} links={data.links}
                onCancel={() => setEditing?.(null)} onSaved={async () => { setEditing?.(null); await reload?.(); }} />
            ) : (
              <QuestionCard q={q} sources={data.sources} visualCount={(data.links[q.id] ?? []).length}
                action={mode === "pick"
                  ? <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-5 w-5" checked={picked.includes(q.id)} onChange={() => onPick?.(q)} />{picked.includes(q.id) ? `#${picked.indexOf(q.id) + 1}` : "Add"}</label>
                  : <button type="button" className={btnGhost} onClick={() => setEditing?.(q.id)}>Edit</button>} />
            )}
          </li>
        ))}
      </ul>
      {list.length > limit && <button type="button" className={`${btnGhost} mt-3`} onClick={() => setLimit(limit + 30)}>Show {Math.min(30, list.length - limit)} more</button>}
      {!list.length && <p className={`${card} mt-3 text-sm text-muted-foreground`}>No questions match. Try fewer filters.</p>}
    </section>
  );
}

function QuestionCard({ q, sources, visualCount, action }: { q: BankQuestion; sources: Source[]; visualCount: number; action: React.ReactNode }) {
  const topic = topicByKey.get(q.topic_key ?? "");
  const source = q.organic ? "Made up by me" : sources.find((s) => s.id === q.source_id)?.name ?? "No source";
  return (
    <div className={`${card} flex gap-3`}>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{q.id}</span>
          <span>{q.subject}{topic ? ` · ${topic.title}` : ""}</span>
          <VersionYears steps={q.steps?.year} core={coreYear(q)} challenge={q.challenge?.year} iseb={{ core: q.iseb_core, steps: q.steps?.iseb, challenge: q.challenge?.iseb }} />
          <span>{TYPE_LABEL[q.type]}</span>
          {q.pen && <span className="rounded bg-emerald-100 px-1 text-emerald-900">✏️ pen</span>}
        </p>
        <p className="mt-1 whitespace-pre-line"><Maths text={q.prompt} /></p>
        {q.type === "choice" && q.options.length > 0 && <p className="mt-1 text-sm text-muted-foreground">{q.options.join(" · ")}</p>}
        <p className="mt-1 text-sm"><span className="text-muted-foreground">Answer:</span> {q.answer ? <Maths text={q.answer} /> : <span className="text-muted-foreground">you mark it</span>}</p>
        <p className="mt-1 text-xs text-muted-foreground">{[source, `${pointsFor(q)} points`, visualCount ? `${visualCount} visual${visualCount > 1 ? "s" : ""}` : null, q.games.length ? `${q.games.length} game${q.games.length > 1 ? "s" : ""}` : null, q.steps || q.challenge ? "Steps/Challenge versions" : null].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

const YEARS = [3, 4, 5, 6, 7, 8, 9];

/** Pick one school year (tap again to clear). */
function YearPick({ value, onChange, name }: { value: number | null | undefined; onChange: (y: number | null) => void; name: string }) {
  return (
    <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label={name}>
      {YEARS.map((y) => { const on = value === y; return (
        <button key={y} type="button" aria-pressed={on} onClick={() => onChange(on ? null : y)}
          className={`min-h-[40px] min-w-[48px] rounded-md border px-2 text-sm font-medium ${on ? YEAR_CLASS[y] : "border-border bg-card text-muted-foreground"}`}>Y{y}</button>
      ); })}
    </div>
  );
}

/** Tick when this version matches the ISEB Common Pre-Test (content up to Year 5, its question styles). */
function IsebToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="mt-2 flex min-h-[40px] items-center gap-2 text-sm">
      <input type="checkbox" className="h-5 w-5" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span>Likely in the <span className={`rounded border px-1 text-xs font-semibold ${ISEB_CLASS}`}>ISEB</span> Pre-Test</span>
    </label>
  );
}

type FormState = {
  subject: string; topic_key: string; years: number[]; year_core: number | null; iseb_core: boolean; type: BankQuestion["type"]; prompt: string; options: string[]; correct: number;
  answer: string; hints: string[]; pen: boolean; source: string; newSource: string; games: string[]; visuals: string[];
  steps: BankVersion | null; challenge: BankVersion | null;
};

/** Create or edit a question. Topic fills in the years and games; everything can be changed. */
export function QuestionForm({ question, sources, visuals, links, onCancel, onSaved }: {
  question?: BankQuestion; sources: Source[]; visuals: VisualRow[]; links: Record<string, string[]>;
  onCancel: () => void; onSaved: (id: string) => Promise<void> | void;
}) {
  const q = question;
  const [f, setF] = useState<FormState>(() => ({
    subject: q?.subject ?? "Maths", topic_key: q?.topic_key ?? "", years: q?.years ?? [], year_core: q ? coreYear(q) : null, iseb_core: q?.iseb_core ?? false, type: q?.type ?? "number", prompt: q?.prompt ?? "",
    options: q?.type === "choice" ? [...q.options, "", "", "", ""].slice(0, Math.max(4, q.options.length)) : ["", "", "", ""],
    correct: q?.type === "choice" ? Math.max(0, q.options.indexOf(q.answer)) : 0,
    answer: q?.type === "choice" ? "" : q?.answer ?? "", hints: [...(q?.hints ?? []), "", ""].slice(0, Math.max(2, q?.hints.length ?? 0)),
    pen: q?.pen ?? false, source: q ? (q.organic ? "organic" : q.source_id ?? "organic") : "organic", newSource: "", games: q?.games ?? [],
    visuals: q ? links[q.id] ?? [] : [], steps: q?.steps ?? null, challenge: q?.challenge ?? null,
  }));
  const [vSearch, setVSearch] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const topics = TOPICS.filter((t) => t.subject === f.subject);
  const setTopic = (key: string) => setF({
    ...f, topic_key: key,
    years: f.years.length && q ? f.years : TOPIC_YEARS[key] ?? f.years,
    year_core: f.year_core ?? (TOPIC_YEARS[key]?.length ? Math.min(...TOPIC_YEARS[key]) : null),
    games: f.games.length && q ? f.games : Object.entries(GAME_TOPICS).filter(([g, ts]) => g !== "boss-level" && ts.includes(key)).map(([g]) => g),
  });
  const filled = f.options.filter((o) => o.trim());
  const ready = f.prompt.trim() && (f.type !== "choice" || (filled.length >= 2 && f.options[f.correct]?.trim())) && (f.source !== "new" || f.newSource.trim());

  async function save() {
    if (!ready) return;
    setBusy(true); setError(null);
    let source_id: string | null = null;
    if (f.source === "new") {
      const { data, error: e } = await supabase.from("question_sources").upsert({ name: f.newSource.trim() }, { onConflict: "name" }).select("id").single();
      if (e) { setBusy(false); setError(e.message); return; }
      source_id = data.id;
    } else if (f.source !== "organic") source_id = f.source;
    const steps = f.steps?.prompt?.trim() ? f.steps : null, challenge = f.challenge?.prompt?.trim() ? f.challenge : null;
    const vYears = [f.year_core, steps?.year, challenge?.year].filter((y): y is number => y != null);
    const row = {
      subject: f.subject, topic_key: f.topic_key || null, year_core: f.year_core, iseb_core: f.iseb_core,
      years: [...new Set(vYears.length ? vYears : f.years)].sort((a, b) => a - b), type: f.type, prompt: f.prompt.trim(),
      options: f.type === "choice" ? filled.map((o) => o.trim()) : [], answer: f.type === "choice" ? f.options[f.correct].trim() : f.answer.trim(),
      hints: f.hints.map((h) => h.trim()).filter(Boolean), pen: f.pen, source_id, organic: f.source === "organic", games: f.games,
      steps, challenge,
    };
    const res = q ? await supabase.from("bank_questions").update(row).eq("id", q.id).select("id").single() : await supabase.from("bank_questions").insert(row).select("id").single();
    if (res.error) { setBusy(false); setError(res.error.message); return; }
    const id = res.data.id as string;
    const before = q ? links[q.id] ?? [] : [];
    const gone = before.filter((v) => !f.visuals.includes(v));
    if (gone.length) await supabase.from("bank_question_visuals").delete().eq("question_id", id).in("visual_id", gone);
    if (f.visuals.length) await supabase.from("bank_question_visuals").upsert(f.visuals.map((visual_id, i) => ({ question_id: id, visual_id, sort_order: i })));
    setBusy(false);
    await onSaved(id);
  }

  const vMatches = visuals.filter((v) => !f.visuals.includes(v.id) && (!vSearch.trim() || `${v.title} ${v.note}`.toLowerCase().includes(vSearch.trim().toLowerCase()))).slice(0, 8);
  const shown = visuals.find((v) => v.id === preview);
  return (
    <form className={`${card} mt-3 space-y-4 border-primary`} onSubmit={(e) => { e.preventDefault(); void save(); }} aria-label={q ? `Edit ${q.id}` : "New question"}>
      <p className="font-medium">{q ? `Edit ${q.id}` : "New question"}</p>

      <label className={label}>Question
        <textarea className={`${input} py-2`} rows={3} value={f.prompt} onChange={(e) => setF({ ...f, prompt: e.target.value })} placeholder="e.g. What is 3/4 of 48?" />
      </label>
      {f.prompt.trim() && <p className="-mt-2 rounded-md bg-background px-3 py-2 text-sm"><span className="text-muted-foreground">He'll see: </span><Maths text={f.prompt} /></p>}
      {q?.pic && <Pic spec={q.pic} />}

      <fieldset>
        <legend className="text-sm">Answer type</legend>
        <div className="mt-1 inline-flex overflow-hidden rounded-md border border-border" role="radiogroup">
          {(["number", "choice", "text"] as const).map((t) => (
            <button key={t} type="button" role="radio" aria-checked={f.type === t} onClick={() => setF({ ...f, type: t })}
              className={`min-h-[44px] px-3 text-sm ${f.type === t ? "bg-primary font-medium text-primary-foreground" : "bg-card"}`}>{TYPE_LABEL[t]}</button>
          ))}
        </div>
      </fieldset>

      {f.type === "choice" ? (
        <fieldset>
          <legend className="text-sm">Options (tick the right one)</legend>
          <div className="mt-1 space-y-2">
            {f.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" name="correct" aria-label={`Option ${i + 1} is right`} className="h-5 w-5" checked={f.correct === i} onChange={() => setF({ ...f, correct: i })} />
                <input className={`${input} mt-0`} value={o} placeholder={`Option ${i + 1}`} onChange={(e) => { const opts = [...f.options]; opts[i] = e.target.value; setF({ ...f, options: opts }); }} />
              </div>
            ))}
            {f.options.length < 6 && <button type="button" className="text-sm text-primary underline" onClick={() => setF({ ...f, options: [...f.options, ""] })}>+ another option</button>}
          </div>
        </fieldset>
      ) : (
        <label className={label}>Answer {f.type === "text" && <span className="text-muted-foreground">(leave blank to mark it yourself)</span>}
          <input className={input} value={f.answer} onChange={(e) => setF({ ...f, answer: e.target.value })} inputMode={f.type === "number" ? "decimal" : "text"} placeholder={f.type === "number" ? "e.g. 36" : ""} />
        </label>
      )}

      <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.pen} onChange={(e) => setF({ ...f, pen: e.target.checked })} />Pen and paper allowed</label>

      <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
        <label className={label}>Subject
          <select className={input} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value, topic_key: "" })}>
            {[...new Set(["Maths", "Science", "Reasoning", "English", "Interview", ...ALL_SUBJECTS])].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className={label}>Topic
          <select className={input} value={f.topic_key} onChange={(e) => setTopic(e.target.value)}>
            <option value="">{topics.length ? "Choose a topic" : "No topics for this subject yet"}</option>
            {topics.map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}
          </select>
        </label>
      </div>

      <fieldset>
        <legend className="text-sm">Year it's pitched at (the question as set)</legend>
        <YearPick name="Core year" value={f.year_core} onChange={(y) => setF({ ...f, year_core: y })} />
        <IsebToggle on={f.iseb_core} onChange={(on) => setF({ ...f, iseb_core: on })} />
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        {f.hints.map((h, i) => (
          <label key={i} className={label}>Hint {i + 1} <span className="text-muted-foreground">(optional)</span>
            <input className={input} value={h} onChange={(e) => { const hs = [...f.hints]; hs[i] = e.target.value; setF({ ...f, hints: hs }); }} />
          </label>
        ))}
      </div>

      <label className={label}>Source
        <select className={input} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}>
          <option value="organic">Made up by me (no source)</option>
          {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          <option value="new">+ Add a new source…</option>
        </select>
      </label>
      {f.source === "new" && <label className={label}>New source name<input className={input} autoFocus value={f.newSource} onChange={(e) => setF({ ...f, newSource: e.target.value })} placeholder="e.g. CGP 11+ Maths" /></label>}

      <fieldset>
        <legend className="text-sm">Visuals to recommend when teaching it</legend>
        <p className="text-xs text-muted-foreground">They show as suggestions in your live console, not on his screen until you choose.</p>
        {f.visuals.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {f.visuals.map((id) => { const v = visuals.find((x) => x.id === id); return (
              <li key={id} className="flex items-center gap-1 rounded-full border border-primary bg-primary/10 pl-3 text-sm">
                <button type="button" className="min-h-[36px]" onClick={() => setPreview(preview === id ? null : id)}>{v?.title ?? "Visual"}</button>
                <button type="button" aria-label={`Remove ${v?.title ?? "visual"}`} className="min-h-[36px] px-2" onClick={() => setF({ ...f, visuals: f.visuals.filter((x) => x !== id) })}>×</button>
              </li>
            ); })}
          </ul>
        )}
        <input type="search" className={`${input} mt-2`} placeholder="Find a visual to add (e.g. number line, bar model)" value={vSearch} onChange={(e) => setVSearch(e.target.value)} />
        {vSearch.trim() && (
          <ul className="mt-1 divide-y divide-border rounded-md border border-border bg-card">
            {vMatches.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-2 px-3">
                <button type="button" className="min-h-[44px] flex-1 text-left text-sm" onClick={() => { setF({ ...f, visuals: [...f.visuals, v.id] }); setVSearch(""); }}>{v.title}</button>
                <button type="button" className="text-xs text-primary underline" onClick={() => setPreview(preview === v.id ? null : v.id)}>Preview</button>
              </li>
            ))}
            {!vMatches.length && <li className="px-3 py-2 text-sm text-muted-foreground">No visual matches. Add one in the live console's "Add a custom visual".</li>}
          </ul>
        )}
        {shown && <div className="mt-2 rounded-md border border-border p-2"><Visual key={shown.id} kind={shown.kind} params={shown.params} title={shown.title} reveal tunable /></div>}
      </fieldset>

      <fieldset>
        <legend className="text-sm">Games it could appear in</legend>
        <div className="mt-1 flex flex-wrap gap-1">
          {ARCADE.filter((g) => g.slug !== "boss-level").map((g) => { const on = f.games.includes(g.slug); return (
            <button key={g.slug} type="button" aria-pressed={on} className={chip(on)} onClick={() => setF({ ...f, games: on ? f.games.filter((x) => x !== g.slug) : [...f.games, g.slug] })}>{g.emoji} {g.title}</button>
          ); })}
        </div>
      </fieldset>

      <details>
        <summary className="min-h-[44px] cursor-pointer py-2 text-sm text-primary">Easier (Steps) and harder (Challenge) versions {f.steps || f.challenge ? "✓" : "(optional)"}</summary>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["steps", "challenge"] as const).map((k) => (
            <div key={k} className="space-y-2">
              <label className={label}>{k === "steps" ? "Steps version" : "Challenge version"}
                <textarea className={`${input} py-2`} rows={3} value={f[k]?.prompt ?? ""} onChange={(e) => setF({ ...f, [k]: { type: f[k]?.type ?? f.type, ...(f[k] ?? {}), prompt: e.target.value } })} />
              </label>
              <label className={label}>Its answer
                <input className={input} value={f[k]?.answer ?? ""} onChange={(e) => setF({ ...f, [k]: { type: f.type, prompt: "", ...(f[k] ?? {}), answer: e.target.value } })} />
              </label>
              <div className="text-sm">Its year
                <YearPick name={`${k === "steps" ? "Steps" : "Challenge"} year`} value={f[k]?.year}
                  onChange={(y) => setF({ ...f, [k]: { type: f.type, prompt: "", ...(f[k] ?? {}), year: y ?? undefined } })} />
                <IsebToggle on={!!f[k]?.iseb} onChange={(on) => setF({ ...f, [k]: { type: f.type, prompt: "", ...(f[k] ?? {}), iseb: on } })} />
              </div>
            </div>
          ))}
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <button className={btn} disabled={!ready || busy}>{busy ? "Saving…" : q ? "Save changes" : "Save question"}</button>
        <button type="button" className={btnGhost} onClick={onCancel}>Cancel</button>
        {!ready && <span className="text-xs text-muted-foreground">{!f.prompt.trim() ? "Write the question first." : f.type === "choice" ? "Add at least two options and tick the right one." : "Name the new source."}</span>}
        {q && <button type="button" className="ml-auto min-h-[44px] px-2 text-xs text-muted-foreground underline" onClick={async () => { await supabase.from("bank_questions").update({ archived: true }).eq("id", q.id); await onSaved(q.id); }}>Hide from the bank</button>}
      </div>
      <ErrorNote text={error} />
    </form>
  );
}
