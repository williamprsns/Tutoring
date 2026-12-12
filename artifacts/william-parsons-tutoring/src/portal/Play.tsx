import { useRef, useState } from "react";
import { ARCADE, gameTopics, gameUrl, PHET, phetUrl } from "./data";

const TONE: Record<string, string> = {
  Maths: "border-sky-200 bg-sky-50 text-sky-950",
  Science: "border-emerald-200 bg-emerald-50 text-emerald-950",
  Reasoning: "border-violet-200 bg-violet-50 text-violet-950",
};

/** Up to `max` topic chips, then "+N more", so a card never turns into a wall of tags. */
function Chips({ items, max = 3, label }: { items: { key: string; title: string; subject: string }[]; max?: number; label: string }) {
  if (!items.length) return null;
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <ul className="mt-2 flex flex-wrap gap-1" aria-label={label}>
      {shown.map((t) => <li key={t.key} className={`rounded-full border px-2 py-0.5 text-xs ${TONE[t.subject] ?? "border-border bg-card"}`}>{t.title}</li>)}
      {rest > 0 && <li className="rounded-full border border-border bg-card px-2 py-0.5 text-xs text-muted-foreground">+{rest} more</li>}
    </ul>
  );
}

/** Games William has sent: one row that scrolls sideways, so it doesn't push everything down. */
export function GameRow({ sent, best, back, preview }: { sent: string[]; best: (slug: string) => number; back: string; preview: boolean }) {
  const games = ARCADE.filter((g) => sent.includes(g.slug));
  const row = useRef<HTMLUListElement>(null);
  if (!games.length) return null;
  const nudge = (dir: number) => row.current?.scrollBy({ left: dir * 488, behavior: "smooth" });
  const arrow = "hidden h-9 w-9 place-items-center rounded-full border border-border bg-card text-foreground hover:border-ring sm:grid";
  return (
    <section className="mt-8" aria-labelledby="games-h">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="games-h" className="font-medium">Games</h2>
        <span className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{games.length} games<span className="sm:hidden"> · swipe for more →</span></span>
          <button type="button" className={arrow} aria-label="Scroll games left" onClick={() => nudge(-1)}>←</button>
          <button type="button" className={arrow} aria-label="Scroll games right" onClick={() => nudge(1)}>→</button>
        </span>
      </div>
      <p className="mb-2 text-sm text-muted-foreground">Just for fun, whenever you like. Each one is a race against the clock.</p>
      <ul ref={row} className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-3">
        {games.map((g, i) => {
          const b = best(g.slug);
          return (
            <li key={g.slug} className="w-[232px] shrink-0 snap-start">
              <a href={gameUrl(g.slug, { back, preview })} className="group flex h-full flex-col rounded-lg border border-border bg-card p-3 !no-underline transition hover:border-ring hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                <span className="flex items-center gap-3">
                  <span aria-hidden className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl ${g.tint ?? "bg-muted"}`}>
                    <span className="play-icon" style={{ animationDelay: `${(i % 5) * 0.4}s` }}>{g.emoji}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium text-foreground">{g.title}</span>
                    {b > 0 ? <span className="block text-xs text-primary">Your best: {b}</span> : <span className="block text-xs text-muted-foreground">{g.slug === "boss-level" ? "30 minutes" : "60 seconds"}</span>}
                  </span>
                </span>
                {g.blurb && <span className="mt-2 block text-sm leading-snug text-muted-foreground">{g.blurb}</span>}
                <span className="mt-auto">
                  {g.slug === "boss-level"
                    ? <ul className="mt-2 flex flex-wrap gap-1" aria-label="What you'll practise"><li className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs text-amber-950">All {gameTopics(g.slug).length} topics, mixed</li></ul>
                    : <Chips items={gameTopics(g.slug)} label="What you'll practise" />}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Simulations William has sent: a compact two-column list with a play button, one line each, and its topics. */
export function SimGrid({ sent }: { sent: string[] }) {
  const sims = PHET.filter((s) => sent.includes(s.slug));
  const [all, setAll] = useState<Record<string, boolean>>({});
  if (!sims.length) return null;
  const FIRST = 4;
  const tone = (s: string) => (s === "maths" ? "Maths" : "Science");
  return (
    <section className="mt-8" aria-labelledby="sims-h">
      <h2 id="sims-h" className="font-medium">Simulations</h2>
      <p className="mb-2 text-sm text-muted-foreground">Have a play: change things and see what happens. No score, no timer. Each opens in a new tab.</p>
      {(["maths", "science"] as const).map((subj) => {
        const full = sims.filter((s) => s.subject === subj);
        if (!full.length) return null;
        const list = all[subj] ? full : full.slice(0, FIRST);
        return (
          <div key={subj} className="mt-3">
            <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{tone(subj)}</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {list.map((s) => (
                <li key={s.slug}>
                  <a href={phetUrl(s.slug)} target="_blank" rel="noopener noreferrer"
                    className="flex h-full items-start gap-3 rounded-lg border border-border bg-card px-3 py-2.5 !no-underline transition hover:border-ring focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                    aria-label={`${s.title}, opens in a new tab`}>
                    <span aria-hidden className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs text-white ${subj === "maths" ? "bg-sky-700" : "bg-emerald-700"}`}>▶</span>
                    <span className="min-w-0">
                      <span className="block font-medium text-foreground">{s.title}</span>
                      {s.blurb && <span className="block text-sm leading-snug text-muted-foreground">{s.blurb}</span>}
                      <Chips items={(s.topics ?? []).map((t) => ({ key: t, title: t, subject: tone(subj) }))} label="Topics" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {full.length > FIRST && (
              <button type="button" className="mt-2 min-h-[44px] text-sm font-medium text-primary underline" aria-expanded={!!all[subj]} onClick={() => setAll((a) => ({ ...a, [subj]: !a[subj] }))}>
                {all[subj] ? `Show fewer ${tone(subj).toLowerCase()} simulations` : `Show all ${full.length} ${tone(subj).toLowerCase()} simulations`}
              </button>
            )}
          </div>
        );
      })}
      <p className="mt-3 text-xs text-muted-foreground">Simulations by PhET Interactive Simulations, University of Colorado Boulder (CC BY 4.0).</p>
    </section>
  );
}
