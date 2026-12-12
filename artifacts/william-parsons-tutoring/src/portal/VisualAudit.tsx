// Checking page: every question of a piece of work, in all three versions, with each recommended visual drawn from that
// version's own numbers (working shown). One screen to see that every visual fits every version before a lesson.
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Assignment, Variant, VisualRow } from "./types";
import { card, Loading, Shell } from "./ui";
import { Maths } from "./Maths";
import { Pic } from "./Pic";
import { Visual } from "./Visual";
import { fitVisual } from "./fit";
import { VARIANT_LABEL, versionOf } from "./live";

const VARIANTS: Variant[] = ["steps", "core", "challenge"];

export function VisualAudit({ assignmentId }: { assignmentId: string }) {
  const [w, setW] = useState<Assignment | null>(null);
  const [visuals, setVisuals] = useState<VisualRow[]>([]);
  const [links, setLinks] = useState<{ question_id: string; visual_id: string; sort_order: number }[]>([]);
  const [only, setOnly] = useState<string>(() => new URLSearchParams(location.search).get("q") ?? "");
  useEffect(() => {
    void (async () => {
      const [a, v, l] = await Promise.all([
        supabase.from("assignments").select("*").eq("id", assignmentId).single(),
        supabase.from("visuals").select("*"),
        supabase.from("visual_links").select("question_id, visual_id, sort_order").eq("assignment_id", assignmentId).order("sort_order"),
      ]);
      setW(a.data as Assignment); setVisuals((v.data as VisualRow[]) ?? []); setLinks((l.data as typeof links) ?? []);
    })();
  }, [assignmentId]);
  if (!w) return <Shell wide><Loading /></Shell>;
  const qs = w.questions.filter((q) => !only || only.split(",").includes(q.id));
  return (
    <Shell wide>
      <h1 className="text-xl font-semibold">Visuals check: {w.title}</h1>
      <p className="text-sm text-muted-foreground">Each question in all three versions, with every recommended visual using that version's numbers.</p>
      <label className="mt-2 block text-sm">Only these questions (e.g. q4,q5)
        <input className="ml-2 rounded border border-border px-2" value={only} onChange={(e) => setOnly(e.target.value)} />
      </label>
      <ol className="mt-4 space-y-6">
        {qs.map((q, i) => {
          const vs = links.filter((l) => l.question_id === q.id).map((l) => visuals.find((v) => v.id === l.visual_id)).filter(Boolean) as VisualRow[];
          return (
            <li key={q.id} id={q.id} className={card}>
              <p className="font-semibold">Q{i + 1} ({q.id}) · {vs.length} visual{vs.length === 1 ? "" : "s"}: {vs.map((v) => `${v.title} [${v.kind}]`).join(", ") || "none"}</p>
              <div className="mt-2 grid gap-3 lg:grid-cols-3">
                {VARIANTS.filter((x) => x === "core" || q[x]).map((x) => {
                  const ver = versionOf(q, x);
                  return (
                    <div key={x} className="rounded border border-border p-2" data-version={`${q.id}.${x}`}>
                      <p className="text-xs font-semibold uppercase text-muted-foreground">{VARIANT_LABEL[x]}</p>
                      <p className="text-sm"><Maths text={ver.prompt} /></p>
                      {ver.options && <p className="text-xs text-muted-foreground">{ver.options.join(" · ")}</p>}
                      {ver.pic && <div className="scale-75 origin-top-left"><Pic spec={ver.pic} /></div>}
                      {vs.filter((v) => v.kind !== "phet").map((v) => {
                        const f = fitVisual(v.kind, v.params, { prompt: ver.prompt, options: ver.options, pic: ver.pic });
                        return f.params
                          ? <div key={v.id} data-fit="ok"><Visual kind={v.kind} params={f.params} title={v.title} reveal /></div>
                          : <p key={v.id} data-fit="none" className="mt-2 rounded bg-amber-50 p-2 text-xs">{v.title}: not shown for this version. {"reason" in f ? f.reason : ""}</p>;
                      })}
                      {vs.some((v) => v.kind === "phet") && <p className="mt-2 text-xs">PhET: {vs.filter((v) => v.kind === "phet").map((v) => v.title.replace(/^PhET:\s*/, "")).join(", ")}</p>}
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </Shell>
  );
}
