import { useMemo } from "react";
import type { Skill, TopicStat } from "./types";
import { ARCADE, gameUrl, topicByKey, topicTitle } from "./data";

/*
 * ZiChen's progress as a game. Designed around what keeps a 10-year-old coming back:
 *  1. Lots of small, certain wins: every answer earns XP, right answers more, so practice always moves the bar.
 *  2. Ranks that need real mastery, not luck: a topic's stars need enough answers AND accuracy AND recent form,
 *     so the badges mean something when William looks at them too.
 *  3. Speed is a bonus crown, never a requirement (time pressure is a known worry for him).
 *  4. A clear "next quest" that points at his weakest tried topic and the game that trains it.
 *  5. Worlds he can see filling up, so the whole 11+ map feels finite and winnable.
 */

export const RANKS = [
  { min: 0, name: "Rookie", icon: "🥚" },
  { min: 3, name: "Explorer", icon: "🧭" },
  { min: 6, name: "Problem Solver", icon: "🔧" },
  { min: 10, name: "Ace", icon: "⚡" },
  { min: 15, name: "Champion", icon: "🏅" },
  { min: 21, name: "Legend", icon: "👑" },
];

// Small worlds (2-5 topics each) so every one feels finishable. Topics not listed fall into "More quests".
const WORLDS: { name: string; icon: string; topics: string[]; colour: string }[] = [
  { name: "Number Kingdom", icon: "🏰", topics: ["maths.mental", "maths.place-value", "maths.decimals", "maths.negatives"], colour: "from-sky-100 to-sky-50 border-sky-300" },
  { name: "Factor Forest", icon: "🌲", topics: ["maths.primes", "maths.hcf-lcm", "maths.powers"], colour: "from-green-100 to-green-50 border-green-300" },
  { name: "Fraction Falls", icon: "🌊", topics: ["maths.fractions-of", "maths.equivalent", "maths.fdp", "maths.percentages", "maths.ordering"], colour: "from-cyan-100 to-cyan-50 border-cyan-300" },
  { name: "Ratio Rapids", icon: "🛶", topics: ["maths.ratio", "maths.proportion"], colour: "from-teal-100 to-teal-50 border-teal-300" },
  { name: "Algebra Forge", icon: "⚒️", topics: ["maths.algebra-one", "maths.algebra-two", "maths.sequences"], colour: "from-orange-100 to-orange-50 border-orange-300" },
  { name: "Geometry Peaks", icon: "🏔️", topics: ["maths.polygons", "maths.triangles", "maths.angles", "maths.area"], colour: "from-indigo-100 to-indigo-50 border-indigo-300" },
  { name: "Measure Marsh", icon: "⏱️", topics: ["maths.time", "maths.speed", "maths.mean", "maths.charts", "maths.probability"], colour: "from-lime-100 to-lime-50 border-lime-300" },
  { name: "Force Field", icon: "🏑", topics: ["science.forces", "science.weight", "science.space"], colour: "from-emerald-100 to-emerald-50 border-emerald-300" },
  { name: "Sound Studio", icon: "🎵", topics: ["science.sound", "science.light", "science.electricity"], colour: "from-violet-100 to-violet-50 border-violet-300" },
  { name: "Chemistry Kitchen", icon: "🧪", topics: ["science.materials", "science.mixtures", "science.enquiry"], colour: "from-amber-100 to-amber-50 border-amber-300" },
  { name: "Living Jungle", icon: "🌿", topics: ["science.living", "science.body", "science.plants"], colour: "from-lime-100 to-green-50 border-green-300" },
  { name: "Puzzle Maze", icon: "🧩", topics: ["reasoning.codes", "reasoning.spatial"], colour: "from-fuchsia-100 to-fuchsia-50 border-fuchsia-300" },
  { name: "Speaking Stage", icon: "🎤", topics: ["interview.speaking", "interview.thinking", "english.writing"], colour: "from-rose-100 to-rose-50 border-rose-300" },
];
const CONFIDENCE = ["Not yet", "Getting there", "Got it"];

export type TopicRank = { stars: 0 | 1 | 2 | 3; crown: boolean; pct: number | null; answered: number; toNext: string };

/** Stars for one topic. 1★ = had a go (5+ answers), 2★ = 70%+ over 10+, 3★ = 85%+ over 20+ with 8 of the last 10 right. Crown = 3★ and under 5 s a question. */
export function rankTopic(s?: TopicStat): TopicRank {
  const answered = s?.answered ?? 0, correct = s?.correct ?? 0;
  const pct = answered ? Math.round((correct / answered) * 100) : null;
  const recentOk = (s?.recent_answered ?? 0) >= 10 ? (s!.recent_correct >= 8) : false;
  let stars: TopicRank["stars"] = 0;
  if (answered >= 5) stars = 1;
  if (stars === 1 && answered >= 10 && (pct ?? 0) >= 70) stars = 2;
  if (stars === 2 && answered >= 20 && (pct ?? 0) >= 85 && recentOk) stars = 3;
  const crown = stars === 3 && (s?.avg_ms ?? 99999) < 5000;
  const toNext =
    stars === 0 ? `${5 - answered} more answer${5 - answered === 1 ? "" : "s"} for your first star`
    : stars === 1 ? (answered < 10 ? `${10 - answered} more answers, then 70% right, for star 2` : `Get your accuracy up to 70% for star 2 (now ${pct}%)`)
    : stars === 2 ? (answered < 20 ? `${20 - answered} more answers at 85%+ for star 3` : (pct ?? 0) < 85 ? `85% right for star 3 (now ${pct}%)` : "Get 8 of your next 10 right for star 3")
    : crown ? "Crowned! Keep it sharp" : "Answer in under 5 seconds on average for the crown 👑";
  return { stars, crown, pct, answered, toNext };
}

/** XP: 2 for every answer (trying counts), 10 more for every right one, 50 per star, 100 per crown. */
export function xpOf(stats: TopicStat[], ranks: TopicRank[]) {
  const answers = stats.reduce((a, s) => a + s.answered * 2 + s.correct * 10, 0);
  return answers + ranks.reduce((a, r) => a + r.stars * 50 + (r.crown ? 100 : 0), 0);
}
/** Level n needs 100 × n × (n − 1) / 2 XP, so each level takes a little longer: 0, 100, 300, 600, 1000… */
export function levelOf(xp: number) {
  let n = 1;
  while (xp >= (100 * (n + 1) * n) / 2) n++;
  const floor = (100 * n * (n - 1)) / 2, ceil = (100 * (n + 1) * n) / 2;
  return { level: n, into: xp - floor, need: ceil - floor };
}

const Stars = ({ n, crown, size = "text-base" }: { n: number; crown?: boolean; size?: string }) => (
  <span className={`${size} leading-none`} aria-label={`${n} of 3 stars${crown ? " and a crown" : ""}`}>
    {[1, 2, 3].map((i) => <span key={i} className={i <= n ? "text-amber-400" : "text-slate-300"} aria-hidden>★</span>)}
    {crown && <span aria-hidden> 👑</span>}
  </span>
);

type QuestProps = {
  stats: TopicStat[] | null; skills: Skill[]; taskPoints: number;
  /** "top" = level card and next quest; "worlds" = the topic worlds. */
  part: "top" | "worlds";
  onRate?: (s: Skill, r: number) => void; preview?: boolean;
  /** Where games send him back to, e.g. his dashboard or the tutor's preview of it. */
  back?: string;
};

export function Quest({ stats, skills, taskPoints, part, onRate, preview, back }: QuestProps) {
  const link = (slug: string) => gameUrl(slug, { back, preview });
  const tiles = useMemo(() => skills.filter((s) => s.topic_key), [skills]);
  const data = useMemo(() => {
    if (!stats) return null;
    const by = new Map(stats.map((s) => [s.topic_key, s]));
    const rows = tiles.map((s) => ({ skill: s, stat: by.get(s.topic_key!), rank: rankTopic(by.get(s.topic_key!)) }));
    const xp = xpOf(stats, rows.map((r) => r.rank)) + taskPoints;
    const totalStars = rows.reduce((a, r) => a + r.rank.stars, 0);
    const rank = [...RANKS].reverse().find((r) => totalStars >= r.min)!;
    const nextRank = RANKS.find((r) => r.min > totalStars);
    // Next quest: the tried topic with the lowest accuracy that has a game; else an untried topic with a game.
    const withGame = rows.filter((r) => topicByKey.get(r.skill.topic_key!)?.game);
    const tried = withGame.filter((r) => r.rank.answered >= 3 && r.rank.stars < 3).sort((a, b) => (a.rank.pct ?? 0) - (b.rank.pct ?? 0));
    const quest = tried[0] ?? withGame.find((r) => r.rank.answered === 0);
    const nearly = rows.filter((r) => r.rank.stars > 0 && r.rank.stars < 3).sort((a, b) => b.rank.answered - a.rank.answered).slice(0, 3);
    return { rows, xp, lvl: levelOf(xp), totalStars, rank, nextRank, quest, nearly };
  }, [stats, tiles, taskPoints]);

  // Same-height placeholders while the numbers load, so the page doesn't jump.
  if (!data) return part === "top"
    ? <div className="space-y-4" aria-hidden><div className="h-28 animate-pulse rounded-xl bg-amber-50" /><div className="h-24 animate-pulse rounded-xl bg-border/40" /></div>
    : <div className="grid grid-cols-2 gap-3" aria-hidden>{WORLDS.slice(0, 6).map((w) => <div key={w.name} className="h-20 animate-pulse rounded-xl bg-border/40" />)}</div>;
  const { rows, lvl, totalStars, rank, nextRank, quest, xp } = data;
  const game = quest ? ARCADE.find((g) => g.slug === topicByKey.get(quest.skill.topic_key!)?.game) : undefined;

  if (part === "top") return (
    <div className="space-y-4">
      {/* Level card */}
      <div className="rounded-xl border border-amber-300 bg-gradient-to-br from-amber-100 via-amber-50 to-white p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow-inner">
            <span className="text-[10px] uppercase tracking-wide">Level</span>
            <span className="text-2xl font-bold leading-none">{lvl.level}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{rank.icon} {rank.name}</p>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-amber-200" role="progressbar" aria-valuenow={lvl.into} aria-valuemax={lvl.need} aria-label="XP to next level">
              <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${Math.round((lvl.into / lvl.need) * 100)}%` }} />
            </div>
            <p className="mt-1 text-xs text-amber-900">{lvl.need - lvl.into} XP to level {lvl.level + 1} · {xp} XP in total</p>
          </div>
        </div>
        <p className="mt-3 text-sm">⭐ {totalStars} star{totalStars === 1 ? "" : "s"} collected{nextRank ? ` · ${nextRank.min - totalStars} more to become ${nextRank.icon} ${nextRank.name}` : " · top rank!"}</p>
      </div>

      {/* Next quest */}
      {quest && game && (
        <a href={link(game.slug)} className="block rounded-xl border-2 border-dashed border-primary bg-card p-4 !no-underline hover:bg-background">
          <p className="text-xs font-medium uppercase tracking-wide text-primary">Next quest</p>
          <p className="mt-1 font-semibold text-foreground">{game.emoji} Level up {quest.skill.title} in {game.title}</p>
          <p className="text-sm text-muted-foreground">{quest.rank.toNext}. Every answer is +2 XP, every right one +10.</p>
        </a>
      )}
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-flow-row-dense grid-cols-2 gap-3">
        {WORLDS.map((w) => {
          const list = w.topics.map((k) => rows.find((r) => r.skill.topic_key === k)).filter(Boolean) as typeof rows;
          if (!list.length) return null;
          const got = list.reduce((a, r) => a + r.rank.stars, 0), max = list.length * 3;
          const done = got === max;
          return (
            <details key={w.name} className={`rounded-xl border bg-gradient-to-br p-3 open:col-span-2 ${w.colour}`}>
              <summary className="cursor-pointer list-none">
                <div className="flex flex-wrap items-center justify-between gap-x-2">
                  <span className="font-semibold leading-tight"><span aria-hidden className="mr-1 text-xl">{w.icon}</span>{w.name}{done ? " 🏆" : ""}</span>
                  <span className="text-sm tabular-nums">{got}/{max} ★</span>
                </div>
                <div className="mt-2 flex gap-1" aria-hidden>
                  {list.map((r) => (
                    <span key={r.skill.id} className={`h-2 flex-1 rounded-full ${r.rank.stars === 3 ? "bg-amber-400" : r.rank.stars === 2 ? "bg-amber-300" : r.rank.stars === 1 ? "bg-amber-200" : "bg-white/70"}`} />
                  ))}
                </div>
              </summary>
              <ul className="mt-3 space-y-2">
                {list.map((r) => {
                  const g = ARCADE.find((a) => a.slug === topicByKey.get(r.skill.topic_key!)?.game);
                  return (
                    <li key={r.skill.id} className="rounded-lg bg-white/80 p-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{topicTitle(r.skill.topic_key)}</span>
                        <Stars n={r.rank.stars} crown={r.rank.crown} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {r.rank.answered ? `${r.rank.pct}% right over ${r.rank.answered}` : "Not tried yet"}{r.stat?.avg_ms ? ` · ${(r.stat.avg_ms / 1000).toFixed(1)}s each` : ""}
                      </p>
                      <p className="text-xs">{r.rank.toNext}{g ? <> · <a href={link(g.slug)} className="text-primary underline">{g.title}</a></> : r.rank.stars < 3 ? " · we'll do this one in a lesson" : ""}</p>
                      {onRate && (
                        <div className="mt-2 border-t border-border pt-2">
                          <p className="mb-1 text-xs text-muted-foreground">How sure do you feel?</p>
                          <div className="grid grid-cols-3 gap-1" role="group" aria-label={`How sure do you feel about ${r.skill.title}?`}>
                            {CONFIDENCE.map((label, i) => {
                              const on = r.skill.self_rating === i + 1;
                              return (
                                <button key={label} type="button" aria-pressed={on} onClick={() => onRate(r.skill, i + 1)}
                                  className={`min-h-[44px] rounded-md border px-1 text-xs font-medium ${on ? "border-sky-700 bg-sky-700 text-white" : "border-border bg-white text-foreground"}`}>{label}</button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">Tap a world to open it. Stars: 1★ have a go (5 answers), 2★ 70% right over 10, 3★ 85% over 20 with 8 of your last 10 right. Answer fast for a 👑 bonus, but being right always matters more.</p>
    </div>
  );
}
