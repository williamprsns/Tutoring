import { levels, topicAnchor, phetUrl, type Level } from "@/data/resources";
import { games } from "@/data/games";

export type DocType = "level" | "subject" | "topic" | "resource" | "paper" | "sim" | "advice" | "game";

export type SearchDoc = {
  id: string;
  type: DocType;
  title: string;
  /** Where it sits, e.g. "A-Level · Mathematics". */
  context: string;
  body: string;
  keywords: string[];
  /** Internal route (starts with /resources) or external URL. */
  href: string;
  external: boolean;
  /** Set for simulation results so the UI can open the in-page player. */
  simSlug?: string;
};

export type SearchResult = SearchDoc & { score: number };

/* Text normalisation ------------------------------------------------------ */

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\b11\s*\+/g, " 11plus ")
    .replace(/\b13\s*\+/g, " 13plus ")
    .replace(/\ba[\s-]?levels?\b/g, " alevel ")
    .replace(/\bas[\s-]level\b/g, " alevel ")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(text: string): string[] {
  return normalise(text).split(" ").filter(Boolean);
}

const STOP = new Set(["the", "a", "an", "of", "for", "and", "to", "in", "on", "with", "how", "do", "i", "my", "is", "what", "best", "some", "me", "find", "get"]);

/** Query words that should also match these words. */
const SYNONYMS: Record<string, string[]> = {
  trig: ["trigonometry", "sohcahtoa"],
  sohcahtoa: ["trigonometry"],
  calc: ["calculus", "differentiation", "integration"],
  calculus: ["differentiation", "integration"],
  diff: ["differentiation"],
  integrate: ["integration"],
  stats: ["statistics"],
  stat: ["statistics"],
  prob: ["probability"],
  mech: ["mechanics"],
  econ: ["economics"],
  eco: ["economics"],
  econs: ["economics"],
  fm: ["further"],
  furthers: ["further"],
  maths: ["mathematics", "math"],
  math: ["maths", "mathematics"],
  pp: ["papers"],
  pastpapers: ["papers"],
  paper: ["papers"],
  pdf: ["papers", "pdf"],
  pdfs: ["papers", "pdf"],
  worksheet: ["questions", "worksheet", "pdf"],
  worksheets: ["questions", "worksheet", "pdf"],
  sim: ["simulation"],
  sims: ["simulation"],
  simulations: ["simulation"],
  phet: ["simulation"],
  interactive: ["simulation"],
  game: ["games"],
  ce: ["common", "entrance"],
  sats: ["ks2"],
  sat: ["ks2"],
  pretest: ["pre", "test"],
  pretests: ["pre", "test"],
  suvat: ["kinematics", "projectiles"],
  shm: ["simple", "harmonic", "oscillations"],
  quadratic: ["quadratics"],
  fractions: ["fraction", "fractions"],
  circuit: ["circuits", "electricity"],
  circuits: ["electricity", "circuit"],
  logs: ["logarithms"],
  log: ["logarithms"],
  vr: ["verbal", "reasoning"],
  nvr: ["non", "verbal", "reasoning"],
  kings: ["king", "scholarship"],
  scholarship: ["scholarship", "case"],
  eton: ["eton"],
  oxbridge: ["tmua", "mat", "admissions"],
  cambridge: ["tmua", "cambridge"],
  oxford: ["mat", "oxford"],
  revision: ["notes", "revision"],
  notes: ["notes", "revision"],
};

/* Index -------------------------------------------------------------------- */

function levelRoute(level: Level, subjectId?: string, anchor?: string): string {
  const params = new URLSearchParams();
  if (subjectId) params.set("subject", subjectId);
  if (anchor) params.set("topic", anchor);
  const query = params.toString();
  return `/resources/${level.id}${query ? `?${query}` : ""}`;
}

export function buildIndex(): SearchDoc[] {
  const docs: SearchDoc[] = [];
  const seen = new Set<string>();
  const push = (doc: SearchDoc) => {
    const key = `${doc.type}|${doc.href}|${doc.context}|${doc.title}`;
    if (seen.has(key)) return;
    seen.add(key);
    docs.push(doc);
  };

  for (const level of levels) {
    push({
      id: `level:${level.id}`,
      type: "level",
      title: level.name,
      context: level.ages,
      body: `${level.summary} ${level.overview.join(" ")}`,
      keywords: [level.tag, level.id],
      href: levelRoute(level),
      external: false,
    });

    level.howToUse.forEach((tip, i) =>
      push({
        id: `advice:${level.id}:how:${i}`,
        type: "advice",
        title: tip,
        context: `${level.tag} · How to use these`,
        body: "",
        keywords: ["advice", "how to revise", "tips", "study"],
        href: levelRoute(level),
        external: false,
      }),
    );

    for (const panel of level.panels ?? []) {
      push({
        id: `advice:${level.id}:${panel.id}`,
        type: "advice",
        title: panel.title,
        context: level.tag,
        body: `${panel.body.join(" ")} ${panel.personal ?? ""}`,
        keywords: ["advice", "entrance", "admissions", "list test", "interview"],
        href: `/resources/${level.id}?panel=${panel.id}`,
        external: false,
      });
      for (const link of panel.links ?? []) {
        push({
          id: `resource:${level.id}:${panel.id}:${link.name}`,
          type: "resource",
          title: link.name,
          context: `${level.tag} · ${panel.title}`,
          body: link.note,
          keywords: [link.by ?? "", link.kind],
          href: link.url,
          external: true,
        });
      }
    }

    for (const subject of level.subjects) {
      const subjectContext = `${level.tag} · ${subject.name}`;
      push({
        id: `subject:${level.id}:${subject.id}`,
        type: "subject",
        title: `${subject.name} (${level.tag})`,
        context: subject.board ?? level.tag,
        body: subject.intro,
        keywords: [subject.id, subject.board ?? ""],
        href: levelRoute(level, subject.id),
        external: false,
      });

      for (const resource of subject.core) {
        push({
          id: `resource:${level.id}:${subject.id}:${resource.name}`,
          type: "resource",
          title: resource.name,
          context: subjectContext,
          body: resource.note,
          keywords: [resource.by ?? "", resource.kind, resource.myPick ? "my pick what i used" : "", resource.cost],
          href: resource.url,
          external: true,
        });
        if (resource.pdf) {
          push({
            id: `paper:${resource.pdf}`,
            type: "paper",
            title: `${resource.name} (PDF)`,
            context: subjectContext,
            body: resource.note,
            keywords: ["pdf", "papers", resource.kind],
            href: resource.pdf,
            external: true,
          });
        }
        for (const paper of resource.papers ?? []) {
          push({
            id: `paper:${paper.url}`,
            type: "paper",
            title: `${resource.name}: ${paper.group && !paper.label.includes(paper.group) ? `${paper.group} ` : ""}${paper.label}`,
            context: subjectContext,
            body: "",
            keywords: ["pdf", "papers", "past paper", resource.by ?? ""],
            href: paper.url,
            external: true,
          });
        }
      }

      for (const topic of subject.topics) {
        const anchor = topicAnchor(level.id, subject.id, topic.name);
        push({
          id: `topic:${anchor}`,
          type: "topic",
          title: topic.name,
          context: subjectContext,
          body: topic.focus,
          keywords: topic.keywords ?? [],
          href: levelRoute(level, subject.id, anchor),
          external: false,
        });
        for (const link of topic.links ?? []) {
          push({
            id: `resource:${anchor}:${link.name}`,
            type: link.pdf ? "paper" : "resource",
            title: link.name,
            context: `${subjectContext} · ${topic.name}`,
            body: link.note,
            keywords: [...(topic.keywords ?? []), link.kind, link.pdf ? "pdf worksheet" : ""],
            href: link.pdf ?? link.url,
            external: true,
          });
        }
        for (const s of topic.sims ?? []) {
          push({
            id: `sim:${anchor}:${s.slug}`,
            type: "sim",
            title: s.title,
            context: `${subjectContext} · ${topic.name}`,
            body: s.tryThis,
            keywords: [...(topic.keywords ?? []), "simulation", "phet", "interactive", topic.name],
            href: phetUrl(s.slug),
            external: true,
            simSlug: s.slug,
          });
        }
      }
    }
  }

  for (const game of games) {
    push({
      id: `game:${game.slug}`,
      type: "game",
      title: game.title,
      context: `${game.level} · ${game.subject}${game.topic ? ` · ${game.topic}` : ""}`,
      body: game.description,
      keywords: ["game", "games", game.topic ?? ""],
      href: game.url,
      external: true,
    });
  }

  return docs;
}

/* Matching ----------------------------------------------------------------- */

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  // Optimal string alignment distance (Levenshtein + adjacent transpositions).
  let prevPrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prevPrev[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prevPrev = prev;
    prev = cur;
  }
  return prev[b.length];
}

function tokenScore(q: string, fieldTokens: string[], fieldText: string): number {
  // Numbers (years, paper numbers) must match exactly: 2019 is not 2016.
  if (/^\d+$/.test(q)) return fieldTokens.includes(q) ? 1 : 0;
  let best = 0;
  for (const t of fieldTokens) {
    if (t === q) return 1;
    if (q.length >= 2 && t.startsWith(q)) best = Math.max(best, 0.85);
    else if (q.length >= 4 && q.startsWith(t) && t.length >= 3) best = Math.max(best, 0.55);
    else if (q.length >= 4) {
      const max = q.length >= 7 ? 2 : 1;
      if (editDistance(q, t, max) <= max) best = Math.max(best, 0.7);
    }
  }
  if (best < 0.6 && q.length >= 3 && fieldText.includes(q)) best = Math.max(best, 0.6);
  return best;
}

type PreparedDoc = {
  doc: SearchDoc;
  fields: { tokens: string[]; text: string; weight: number }[];
  titleText: string;
};

const TYPE_BONUS: Record<DocType, number> = {
  topic: 0.35,
  level: 0.3,
  subject: 0.3,
  resource: 0.2,
  paper: 0.1,
  sim: 0.15,
  advice: 0.1,
  game: 0.25,
};

export function createSearcher(docs: SearchDoc[]) {
  const prepared: PreparedDoc[] = docs.map((doc) => {
    const title = normalise(doc.title);
    const keywords = normalise(doc.keywords.join(" "));
    const context = normalise(doc.context);
    const body = normalise(doc.body);
    return {
      doc,
      titleText: title,
      fields: [
        { tokens: title.split(" "), text: title, weight: 3 },
        { tokens: keywords.split(" "), text: keywords, weight: 2 },
        { tokens: context.split(" "), text: context, weight: 1.4 },
        { tokens: body.split(" "), text: body, weight: 1 },
      ],
    };
  });

  return function search(query: string, limit = 24): SearchResult[] {
    const raw = tokens(query).filter((t) => !STOP.has(t));
    if (raw.length === 0) return [];
    const phrase = normalise(query);

    const results: SearchResult[] = [];
    for (const p of prepared) {
      let total = 0;
      let misses = 0;
      let numberMissed = false;
      for (const q of raw) {
        const alternatives = [q, ...(SYNONYMS[q] ?? [])];
        let best = 0;
        for (const alt of alternatives) {
          for (const field of p.fields) {
            const s = tokenScore(alt, field.tokens, field.text) * field.weight * (alt === q ? 1 : 0.9);
            if (s > best) best = s;
          }
        }
        if (best === 0) {
          misses++;
          if (/^\d+$/.test(q)) numberMissed = true;
        }
        total += best;
      }
      const allowedMisses = raw.length >= 4 ? 1 : 0;
      if (numberMissed || misses > allowedMisses || total === 0) continue;
      if (phrase.length >= 3 && p.titleText.includes(phrase)) total += 2;
      total = total / raw.length + TYPE_BONUS[p.doc.type] - misses * 0.8;
      results.push({ ...p.doc, score: total });
    }
    results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
    // Drop weak fuzzy matches when there are strong ones.
    const top = results[0]?.score ?? 0;
    return results.filter((r) => r.score >= top * 0.5).slice(0, limit);
  };
}

let cached: ((query: string, limit?: number) => SearchResult[]) | null = null;
export function search(query: string, limit?: number): SearchResult[] {
  if (!cached) cached = createSearcher(buildIndex());
  return cached(query, limit);
}
