import { gameTopics } from "./data";

const TONE: Record<string, string> = {
  Maths: "border-sky-300 bg-sky-50 text-sky-950",
  Science: "border-emerald-300 bg-emerald-50 text-emerald-950",
  Reasoning: "border-violet-300 bg-violet-50 text-violet-950",
};

/** "What you're practising" tags for a game, shown to William and to ZiChen. */
export function GameTopics({ slug, label = "Practises", className = "" }: { slug: string; label?: string; className?: string }) {
  const topics = gameTopics(slug);
  if (!topics.length) return null;
  return (
    <div className={`mt-1 ${className}`}>
      <span className="sr-only">{label}: </span>
      <ul className="flex flex-wrap gap-1" aria-label={label}>
        {topics.map((t) => (
          <li key={t.key} className={`rounded-full border px-2 py-0.5 text-xs ${TONE[t.subject] ?? "border-border bg-card"}`}>{t.title}</li>
        ))}
      </ul>
    </div>
  );
}
