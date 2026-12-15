// A booked lesson, before it happens: how many questions there are in each area and a short label for each one
// ("Prime numbers"), so ZiChen can see what's coming and warm up with the matching game or simulation. The questions
// themselves stay hidden: lesson_preview() only sends each question's position, topic and label.
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Lesson, LiveSession } from "./types";
import { card, Loading, Shell } from "./ui";
import { gameUrl, PHET, phetUrl, topicByKey, ARCADE } from "./data";

type Row = { pos: number; question_id: string; topic: string; label: string };

/** The broad area a topic belongs to, as he'd say it. */
export function areaOf(topic: string): string {
  if (topic.startsWith("interview")) return "Interview";
  if (topic === "reasoning.spatial") return "Non-verbal reasoning";
  if (topic.startsWith("reasoning")) return "Verbal reasoning";
  if (topic.startsWith("science")) return "Science";
  if (topic.startsWith("english")) return "English";
  if (topic.startsWith("maths")) return "Maths";
  return "Other";
}
const AREA_STYLE: Record<string, { emoji: string; tile: string }> = {
  Interview: { emoji: "🎤", tile: "border-violet-300 bg-violet-50" },
  Maths: { emoji: "🔢", tile: "border-sky-300 bg-sky-50" },
  "Verbal reasoning": { emoji: "🔤", tile: "border-fuchsia-300 bg-fuchsia-50" },
  "Non-verbal reasoning": { emoji: "🧊", tile: "border-amber-300 bg-amber-50" },
  Science: { emoji: "🔬", tile: "border-emerald-300 bg-emerald-50" },
  English: { emoji: "✍️", tile: "border-rose-300 bg-rose-50" },
  Other: { emoji: "❓", tile: "border-slate-300 bg-slate-50" },
};
/** Science and maths topics with no game yet, matched to a PhET simulation he can try instead. */
const SIM_FOR: Record<string, string> = {
  "science.electricity": "circuit-construction-kit-dc",
  "science.materials": "states-of-matter-basics",
  "science.forces": "forces-and-motion-basics",
  "science.space": "gravity-and-orbits",
  "maths.area": "area-builder",
};

export function LessonPreview({ lessonId, studentId, preview = false }: { lessonId: string; studentId?: string; preview?: boolean }) {
  const [lesson, setLesson] = useState<Lesson | null | undefined>(undefined);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [sess, setSess] = useState<LiveSession | null>(null);
  useEffect(() => {
    void (async () => {
      const [l, p, s] = await Promise.all([
        supabase.from("lessons").select("*").eq("id", lessonId).maybeSingle(),
        supabase.rpc("lesson_preview", { p_lesson: lessonId }),
        supabase.from("live_sessions").select("*").eq("lesson_id", lessonId).eq("practice", false).order("created_at", { ascending: false }).limit(1),
      ]);
      setLesson((l.data as Lesson | null) ?? null);
      setRows(((p.data as Row[] | null) ?? []).sort((a, b) => a.pos - b.pos));
      setSess(((s.data as LiveSession[] | null) ?? [])[0] ?? null);
    })();
  }, [lessonId]);

  const home = preview ? `/tutor/${studentId}/as` : "/";
  const back = preview ? `/portal/tutor/${studentId}/as/preview/${lessonId}` : `/portal/preview/${lessonId}`;
  const groups = useMemo(() => {
    const out: { area: string; items: (Row & { n: number })[]; topics: string[] }[] = [];
    (rows ?? []).forEach((r, i) => {
      const area = areaOf(r.topic);
      let g = out.find((x) => x.area === area);
      if (!g) { g = { area, items: [], topics: [] }; out.push(g); }
      g.items.push({ ...r, n: i + 1 });
      if (r.topic && !g.topics.includes(r.topic)) g.topics.push(r.topic);
    });
    return out;
  }, [rows]);

  if (lesson === undefined || rows === null) return <Shell back={{ href: home, label: "My dashboard" }}><Loading /></Shell>;
  if (!lesson) return <Shell back={{ href: home, label: "My dashboard" }}><p>This lesson isn't ready to look at yet.</p></Shell>;

  const when = new Date(lesson.starts_at).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const reviewHref = sess && (preview ? `/tutor/${studentId}/as/lesson/${sess.id}` : `/lesson/${sess.id}`);
  const liveNow = sess?.status === "live";

  /** Ways to warm up for a topic: its game, or a simulation if there's no game. */
  const warmUps = (topics: string[]) => {
    const seen = new Set<string>();
    const out: { key: string; label: string; href: string; external: boolean }[] = [];
    for (const t of topics) {
      const game = topicByKey.get(t)?.game;
      if (game && !seen.has(game)) {
        seen.add(game);
        const g = ARCADE.find((a) => a.slug === game);
        out.push({ key: game, label: `${g?.emoji ?? "🎮"} ${g?.title ?? game}`, href: gameUrl(game, { back, preview }), external: false });
      } else if (!game && SIM_FOR[t] && !seen.has(SIM_FOR[t])) {
        const slug = SIM_FOR[t]; seen.add(slug);
        out.push({ key: slug, label: `🧪 ${PHET.find((s) => s.slug === slug)?.title ?? slug}`, href: phetUrl(slug), external: true });
      }
    }
    return out;
  };

  return (
    <Shell back={{ href: home, label: "My dashboard" }} wide>
      <p className="text-sm text-muted-foreground">{when}</p>
      <h1 className="text-3xl font-semibold">{lesson.title}</h1>
      {liveNow ? (
        <p className={`${card} mt-3 border-emerald-400 bg-emerald-50`}>The lesson has started! {preview ? "" : <Link href="/live" className="font-medium">Join it now →</Link>}</p>
      ) : reviewHref ? (
        <p className={`${card} mt-3`}>This lesson has happened. <Link href={reviewHref} className="font-medium">See every question and your answers →</Link></p>
      ) : (
        <p className="mt-2 text-base">
          {rows.length} questions, in {groups.length} {groups.length === 1 ? "area" : "areas"}. You'll see the questions themselves in the lesson.
          Have a go at the games below to warm up.
        </p>
      )}

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Questions in each area">
        {groups.map((g) => (
          <li key={g.area} className={`rounded-full border px-3 py-1 text-sm font-medium ${AREA_STYLE[g.area]?.tile ?? ""}`}>
            {AREA_STYLE[g.area]?.emoji} {g.area}: {g.items.length}
          </li>
        ))}
      </ul>

      {groups.map((g) => {
        const ups = warmUps(g.topics);
        return (
          <section key={g.area} className="mt-6" aria-labelledby={`area-${g.area}`}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`area-${g.area}`} className="text-lg font-semibold">{AREA_STYLE[g.area]?.emoji} {g.area} <span className="font-normal text-muted-foreground">· {g.items.length} {g.items.length === 1 ? "question" : "questions"}</span></h2>
              {ups.length > 0 && !reviewHref && (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Get ready:</span>
                  {ups.map((u) => (
                    <a key={u.key} href={u.href} {...(u.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="inline-flex min-h-[40px] items-center rounded-full border border-border bg-card px-3 font-medium !no-underline hover:border-ring">{u.label}</a>
                  ))}
                </span>
              )}
            </div>
            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {g.items.map((r) => (
                <li key={r.question_id} className={`flex min-h-[84px] flex-col rounded-lg border p-3 ${AREA_STYLE[g.area]?.tile ?? ""}`}>
                  <span className="text-sm font-semibold">Q{r.n}</span>
                  <span className="mt-1 text-base">{r.label || topicByKey.get(r.topic)?.title || "Question"}</span>
                  <span className="mt-auto pt-1 text-xs text-muted-foreground">🔒 opens in the lesson</span>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </Shell>
  );
}
