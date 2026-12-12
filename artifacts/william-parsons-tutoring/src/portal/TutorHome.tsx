import { useEffect, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { callFunction, supabase } from "./supabase";
import type { Lesson, Profile, Student } from "./types";
import { btn, card, ErrorNote, input, label, Loading, Shell } from "./ui";
import { fmtWhen } from "./data";

type Row = Student & { profiles: Pick<Profile, "display_name" | "username"> };

export function TutorHome() {
  const [students, setStudents] = useState<Row[] | null>(null);
  const [next, setNext] = useState<Lesson[]>([]);
  const [open, setOpen] = useState(false);

  async function load() {
    const [{ data: s }, { data: l }] = await Promise.all([
      supabase.from("students").select("*, profiles(display_name, username)").order("created_at"),
      supabase.from("lessons").select("*").eq("status", "scheduled").gte("ends_at", new Date().toISOString()).order("starts_at").limit(20),
    ]);
    setStudents((s as Row[] | null) ?? []);
    setNext((l as Lesson[] | null) ?? []);
  }
  useEffect(() => { void load(); }, []);

  return (
    <Shell title="Your pupils">
      <div className="mb-4 flex flex-wrap gap-2"><Link href="/tutor/questions" className={btn}>Question bank</Link></div>
      {students === null ? <Loading /> : (
        <div className="space-y-3">
          {students.length === 0 && <p className={`${card} text-sm text-muted-foreground`}>No pupils yet. Add the first one below.</p>}
          {students.map((s) => {
            const upcoming = next.find((l) => l.student_id === s.id);
            return (
              <Link key={s.id} href={`/tutor/${s.id}`} className={`${card} flex min-h-[44px] items-center justify-between gap-3 hover:border-ring`}>
                <span>
                  <span className="block font-medium">{s.profiles.display_name}</span>
                  <span className="block text-sm text-muted-foreground">{[s.year_group, s.school, `@${s.profiles.username}`].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="text-right text-sm text-muted-foreground">{upcoming ? `Next: ${fmtWhen(upcoming.starts_at)}` : "No lesson booked"}<span className="block">{s.points} points</span></span>
              </Link>
            );
          })}
          <details className={card} open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
            <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-medium text-primary">+ Add a pupil</summary>
            <NewStudent onDone={() => { setOpen(false); void load(); }} />
          </details>
        </div>
      )}
    </Shell>
  );
}

function NewStudent({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ display_name: "", username: "", password: "", year_group: "", school: "", goal: "", interests: "", parent_name: "", parent_email: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const r = await callFunction<{ id: string }>("admin-users", {
      action: "create_student", ...f,
      interests: f.interests.split(",").map((x) => x.trim()).filter(Boolean),
    });
    setBusy(false);
    if (r.error) { setError(r.error); return; }
    onDone();
  }

  return (
    <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className={label}>Name<input className={input} value={f.display_name} onChange={set("display_name")} required /></label>
      <label className={label}>Username (for signing in)<input className={input} value={f.username} onChange={set("username")} autoCapitalize="none" required placeholder="e.g. zichen" /></label>
      <label className={label}>Password (8+ characters)<input className={input} value={f.password} onChange={set("password")} required minLength={8} /></label>
      <label className={label}>Year group<select className={input} value={f.year_group} onChange={set("year_group")}>
        <option value="">Choose</option>{Array.from({ length: 10 }, (_, i) => `Year ${i + 4}`).map((y) => <option key={y}>{y}</option>)}
      </select></label>
      <label className={label}>School<input className={input} value={f.school} onChange={set("school")} /></label>
      <label className={label}>Aiming for<input className={input} value={f.goal} onChange={set("goal")} placeholder="e.g. Eton, 13+ via the ISEB pre-test" /></label>
      <label className={`${label} sm:col-span-2`}>Interests (comma separated)<input className={input} value={f.interests} onChange={set("interests")} placeholder="swimming, hockey, piano" /></label>
      <label className={label}>Parent's name<input className={input} value={f.parent_name} onChange={set("parent_name")} /></label>
      <label className={label}>Parent's email<input className={input} type="email" value={f.parent_email} onChange={set("parent_email")} /></label>
      <p className="text-sm text-muted-foreground sm:col-span-2">Lesson emails go to studio@williamparsons.me until you switch them to the parent in the pupil's Profile. School, aims and interests can be picked from lists there too.</p>
      <button className={`${btn} sm:col-span-2`} disabled={busy}>{busy ? "Creating…" : "Create login"}</button>
      <ErrorNote text={error} />
    </form>
  );
}
