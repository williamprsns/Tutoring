import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearch } from "wouter";
import {
  getLevel,
  levels,
  phetEmbed,
  phetThumb,
  topicAnchor,
  type Level,
  type Panel,
  type Paper,
  type Resource,
  type Sim,
  type Subject,
  type Topic,
} from "@/data/resources";
import { games, gamesFor } from "@/data/games";
import { SmartSearch } from "@/components/SmartSearch";

/* Shared helpers ------------------------------------------------------------ */

// Counts in-app page changes so "Back" only uses browser history when the
// previous page was part of this site; otherwise it goes to the resources home.
let inAppNavigations = 0;

export function NavTracker() {
  const [location] = useLocation();
  const searchString = useSearch();
  useEffect(() => {
    inAppNavigations += 1;
  }, [location, searchString]);
  return null;
}

function BackButton() {
  const [, setLocation] = useLocation();
  return (
    <button
      type="button"
      className="back-button"
      onClick={() => {
        if (inAppNavigations > 1 && window.history.length > 1) window.history.back();
        else setLocation("/resources");
      }}
      data-testid="button-back"
    >
      <span aria-hidden="true">←</span> Back
    </button>
  );
}

function ChineseNote() {
  let zh = false;
  try {
    zh = window.localStorage.getItem("william-language") === "zh";
  } catch {
    zh = false;
  }
  if (!zh) return null;
  return (
    <p className="zh-note" lang="zh-CN" data-testid="text-zh-note">
      学习资源页面目前以英文呈现，因为这里推荐的笔记、真题和练习本身都是英文资料，也与英国考试的实际语言一致。如有任何问题，欢迎用中文联系我。
    </p>
  );
}

type OpenSim = { slug: string; title: string; tryThis: string } | null;

function useSimPlayer() {
  const [sim, setSim] = useState<OpenSim>(null);
  const open = useCallback((slug: string, title: string, tryThis: string) => setSim({ slug, title, tryThis }), []);
  const close = useCallback(() => setSim(null), []);
  return { sim, open, close };
}

function countLevel(level: Level) {
  const urls = new Set<string>();
  const papers = new Set<string>();
  const sims = new Set<string>();
  for (const subject of level.subjects) {
    subject.core.forEach((r) => {
      urls.add(r.url);
      r.papers?.forEach((p) => papers.add(p.url));
      if (r.pdf) papers.add(r.pdf);
    });
    subject.topics.forEach((t) => {
      t.links?.forEach((r) => {
        urls.add(r.url);
        if (r.pdf) papers.add(r.pdf);
      });
      t.sims?.forEach((s) => sims.add(s.slug));
    });
  }
  return { resources: urls.size, papers: papers.size, sims: sims.size };
}

function costLabel(cost: Resource["cost"]): string {
  if (cost === "free") return "Free";
  if (cost === "paid") return "Paid";
  return "Free + paid";
}

/* Simulation player ----------------------------------------------------------- */

function SimModal({ sim, onClose }: { sim: OpenSim; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!sim) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [sim, onClose]);

  if (!sim) return null;
  return (
    <div className="sim-backdrop" onMouseDown={onClose} data-testid="sim-modal">
      <div
        className="sim-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sim-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="sim-dialog-bar">
          <div>
            <p className="sim-dialog-eyebrow">PhET simulation</p>
            <h2 id="sim-title">{sim.title}</h2>
            {sim.tryThis ? <p className="sim-dialog-try">Try this: {sim.tryThis}</p> : null}
          </div>
          <div className="sim-dialog-actions">
            <a href={phetEmbed(sim.slug)} target="_blank" rel="noopener noreferrer" className="button-quiet">
              Full screen ↗
            </a>
            <button ref={closeRef} type="button" className="button-quiet" onClick={onClose} data-testid="button-sim-close">
              Close ✕
            </button>
          </div>
        </div>
        <iframe
          className="sim-frame"
          src={phetEmbed(sim.slug)}
          title={`${sim.title} simulation`}
          allow="fullscreen"
          allowFullScreen
        />
        <p className="sim-credit">
          Simulation by{" "}
          <a href="https://phet.colorado.edu" target="_blank" rel="noopener noreferrer">
            PhET Interactive Simulations
          </a>
          , University of Colorado Boulder (CC BY 4.0).
        </p>
      </div>
    </div>
  );
}

function SimTile({ sim, onOpen }: { sim: Sim; onOpen: (slug: string, title: string, tryThis: string) => void }) {
  const [broken, setBroken] = useState(false);
  return (
    <button
      type="button"
      className="sim-tile"
      onClick={() => onOpen(sim.slug, sim.title, sim.tryThis)}
      data-testid={`button-sim-${sim.slug}`}
    >
      <span className="sim-thumb">
        {broken ? (
          <span className="sim-thumb-fallback" aria-hidden="true">
            🧪
          </span>
        ) : (
          <img src={phetThumb(sim.slug)} alt="" loading="lazy" onError={() => setBroken(true)} />
        )}
        <span className="sim-play" aria-hidden="true">
          ▶
        </span>
      </span>
      <span className="sim-body">
        <span className="sim-title">{sim.title}</span>
        <span className="sim-try">{sim.tryThis}</span>
      </span>
    </button>
  );
}

/* Resources and papers ---------------------------------------------------------- */

function groupPapers(papers: Paper[]): [string, Paper[]][] {
  const groups = new Map<string, Paper[]>();
  for (const paper of papers) {
    const key = paper.group ?? "";
    groups.set(key, [...(groups.get(key) ?? []), paper]);
  }
  return [...groups.entries()];
}

function PapersDrawer({ resource }: { resource: Resource }) {
  const papers = resource.papers ?? [];
  return (
    <details className="papers-drawer" data-testid={`papers-${resource.name}`}>
      <summary>
        <span aria-hidden="true">📄</span> {papers.length} free PDFs
      </summary>
      <div className="papers-groups">
        {groupPapers(papers).map(([group, list]) => (
          <div className="papers-group" key={group || "all"}>
            {group ? <span className="papers-group-label">{group}</span> : null}
            <span className="papers-links">
              {list.map((paper) => (
                <a
                  key={paper.url}
                  href={paper.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pdf-chip"
                  data-testid="link-paper"
                >
                  {paper.label}
                </a>
              ))}
            </span>
          </div>
        ))}
      </div>
      <p className="papers-note">Each PDF opens in a new tab from the official source.</p>
    </details>
  );
}

function ResourceTile({ resource }: { resource: Resource }) {
  return (
    <div className={`resource-tile ${resource.myPick ? "my-pick" : ""}`} data-testid={`tile-resource-${resource.name}`}>
      <span className="resource-meta">
        <span className="resource-kind">{resource.kind}</span>
        <span className="resource-cost">{costLabel(resource.cost)}</span>
        {resource.myPick ? <span className="resource-pick">★ What I used</span> : null}
      </span>
      <a className="resource-name stretched" href={resource.url} target="_blank" rel="noopener noreferrer">
        {resource.name} <span aria-hidden="true">↗</span>
      </a>
      {resource.by ? <span className="resource-by">{resource.by}</span> : null}
      <span className="resource-note">{resource.note}</span>
      {resource.pdf ? (
        <a className="pdf-chip lifted" href={resource.pdf} target="_blank" rel="noopener noreferrer" data-testid="link-pdf">
          📄 Open PDF
        </a>
      ) : null}
      {resource.papers?.length ? <PapersDrawer resource={resource} /> : null}
    </div>
  );
}

function ResourceLine({ resource }: { resource: Resource }) {
  return (
    <li className="resource-line">
      <a href={resource.url} target="_blank" rel="noopener noreferrer">
        {resource.name}
      </a>
      {resource.pdf ? (
        <a className="pdf-chip small" href={resource.pdf} target="_blank" rel="noopener noreferrer" data-testid="link-pdf">
          PDF
        </a>
      ) : null}
      <span className="resource-line-note">{resource.note}</span>
    </li>
  );
}

/* Topics -------------------------------------------------------------------------- */

function TopicGames({ level, subject, topic }: { level: Level; subject: Subject; topic: Topic }) {
  const list = gamesFor(level.id, subject.id, topic.name);
  if (list.length === 0) {
    return (
      <div className="topic-games coming-soon">
        <span className="coming-soon-badge">🎮 Game coming soon</span>
        <span>I'll add one here once I've built it with a student studying this topic.</span>
      </div>
    );
  }
  return (
    <div className="topic-games">
      {list.map((game) => (
        <a
          key={game.slug}
          className="game-chip"
          href={game.url}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`link-game-${game.slug}`}
        >
          <span aria-hidden="true">{game.emoji ?? "🎮"}</span> {game.title}
          {game.designedWith ? <span className="game-credit"> · designed with {game.designedWith}</span> : null}
        </a>
      ))}
    </div>
  );
}

function TopicItem({
  level,
  subject,
  topic,
  open,
  highlighted,
  onToggle,
  onOpenSim,
}: {
  level: Level;
  subject: Subject;
  topic: Topic;
  open: boolean;
  highlighted: boolean;
  onToggle: (open: boolean) => void;
  onOpenSim: (slug: string, title: string, tryThis: string) => void;
}) {
  const id = topicAnchor(level.id, subject.id, topic.name);
  const pdfCount = topic.links?.filter((l) => l.pdf).length ?? 0;
  return (
    <details
      className={`topic ${highlighted ? "highlight" : ""}`}
      id={id}
      open={open}
      onToggle={(e) => onToggle((e.currentTarget as HTMLDetailsElement).open)}
      data-testid={`topic-${id}`}
    >
      <summary>
        <span className="topic-name">{topic.name}</span>
        <span className="topic-badges">
          {pdfCount ? <span className="topic-badge">📄 {pdfCount}</span> : null}
          {topic.sims?.length ? <span className="topic-badge">🧪 {topic.sims.length}</span> : null}
        </span>
      </summary>
      <div className="topic-body">
        <p className="topic-focus">{topic.focus}</p>
        {topic.links?.length ? (
          <ul className="resource-lines">
            {topic.links.map((resource) => (
              <ResourceLine key={resource.url} resource={resource} />
            ))}
          </ul>
        ) : (
          <p className="topic-hint">Use the "Start here" resources above, filtered to this topic.</p>
        )}
        {topic.sims?.length ? (
          <>
            <p className="topic-label">Play with it</p>
            <div className="sim-grid">
              {topic.sims.map((sim) => (
                <SimTile key={sim.slug} sim={sim} onOpen={onOpenSim} />
              ))}
            </div>
          </>
        ) : null}
        <TopicGames level={level} subject={subject} topic={topic} />
      </div>
    </details>
  );
}

function SubjectView({
  level,
  subject,
  openTopics,
  highlight,
  setTopicOpen,
  onOpenSim,
}: {
  level: Level;
  subject: Subject;
  openTopics: Set<string>;
  highlight: string | null;
  setTopicOpen: (anchor: string, open: boolean) => void;
  onOpenSim: (slug: string, title: string, tryThis: string) => void;
}) {
  const subjectGames = games.filter((g) => g.level === level.id && g.subject === subject.id && !g.topic);
  return (
    <div className="subject-view" role="tabpanel">
      <div className="subject-intro">
        {subject.board ? <p className="eyebrow">{subject.board}</p> : null}
        <p>{subject.intro}</p>
      </div>

      <h3 className="resources-subheading">Start here</h3>
      <div className="tile-grid">
        {subject.core.map((resource) => (
          <ResourceTile key={resource.name + resource.url} resource={resource} />
        ))}
      </div>

      <h3 className="resources-subheading">By topic</h3>
      <p className="topic-legend">
        Open a topic for worksheets (📄), simulations to play with (🧪) and games from lessons.
      </p>
      <div className="topic-list">
        {subject.topics.map((topic) => {
          const anchor = topicAnchor(level.id, subject.id, topic.name);
          return (
            <TopicItem
              key={anchor}
              level={level}
              subject={subject}
              topic={topic}
              open={openTopics.has(anchor)}
              highlighted={highlight === anchor}
              onToggle={(open) => setTopicOpen(anchor, open)}
              onOpenSim={onOpenSim}
            />
          );
        })}
      </div>

      {subjectGames.length ? (
        <>
          <h3 className="resources-subheading">More games</h3>
          <div className="topic-games">
            {subjectGames.map((game) => (
              <a key={game.slug} className="game-chip" href={game.url} target="_blank" rel="noopener noreferrer">
                <span aria-hidden="true">{game.emoji ?? "🎮"}</span> {game.title}
              </a>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function InfoPanel({ panel, highlighted }: { panel: Panel; highlighted: boolean }) {
  return (
    <section className={`info-panel ${highlighted ? "highlight" : ""}`} id={panel.id} aria-labelledby={`${panel.id}-title`}>
      <h2 id={`${panel.id}-title`}>{panel.title}</h2>
      <ol className="info-steps">
        {panel.body.map((paragraph) => (
          <li key={paragraph}>{paragraph}</li>
        ))}
      </ol>
      {panel.personal ? <blockquote className="info-quote">{panel.personal}</blockquote> : null}
      {panel.links?.length ? (
        <div className="info-links">
          {panel.links.map((link) => (
            <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer" className="pdf-chip">
              {link.name} ↗
            </a>
          ))}
        </div>
      ) : null}
    </section>
  );
}

/* Pages ------------------------------------------------------------------------------ */

export function ResourcesHome() {
  const player = useSimPlayer();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Study resources | William Parsons";
  }, []);
  return (
    <div className="resources-page">
      <section className="resources-hero">
        <ChineseNote />
        <p className="eyebrow">Resources</p>
        <h1>Study resources</h1>
        <p className="resources-lede">
          The resources I'd point any student to, sorted by stage, subject and topic: free past papers, worksheets,
          simulations to play with and games from lessons. Where I used something heavily myself, it's starred. Every
          link goes to the people who made it, and I'm not affiliated with any of them.
        </p>
        <SmartSearch onOpenSim={player.open} />
      </section>
      <div className="level-grid">
        {levels.map((level) => {
          const counts = countLevel(level);
          const gameCount = games.filter((g) => g.level === level.id).length;
          return (
            <Link key={level.id} href={`/resources/${level.id}`} className="level-tile" data-testid={`link-level-${level.id}`}>
              <span className="level-emoji" aria-hidden="true">
                {level.emoji}
              </span>
              <span className="level-tag">{level.tag}</span>
              <span className="level-name">{level.name}</span>
              <span className="level-ages">{level.ages}</span>
              <span className="level-summary">{level.summary}</span>
              <span className="level-stats">
                <span>{level.subjects.length} subjects</span>
                <span>{counts.resources} resources</span>
                <span>{counts.papers} PDFs</span>
                <span>{counts.sims} simulations</span>
                {gameCount ? <span>{gameCount} games</span> : null}
              </span>
            </Link>
          );
        })}
      </div>
      <SimModal sim={player.sim} onClose={player.close} />
    </div>
  );
}

export function LevelPage() {
  const params = useParams<{ level: string }>();
  const searchString = useSearch();
  const level = getLevel(params.level ?? "");
  const player = useSimPlayer();
  const [subjectId, setSubjectId] = useState<string | undefined>(undefined);
  const [openTopics, setOpenTopics] = useState<Set<string>>(new Set());
  const [highlight, setHighlight] = useState<string | null>(null);

  // React to the URL: ?subject=…&topic=… or ?panel=…
  useEffect(() => {
    if (!level) return;
    document.title = `${level.name} resources | William Parsons`;
    const query = new URLSearchParams(searchString);
    const subjectParam = query.get("subject");
    const topicParam = query.get("topic");
    const panelParam = query.get("panel");
    const validSubject = level.subjects.find((s) => s.id === subjectParam)?.id;
    setSubjectId(validSubject);
    setOpenTopics(topicParam ? new Set([topicParam]) : new Set());
    const target = topicParam ?? panelParam;
    setHighlight(target);
    if (!target) {
      window.scrollTo(0, 0);
      return;
    }
    const timer = window.setTimeout(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    const clear = window.setTimeout(() => setHighlight(null), 2600);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(clear);
    };
  }, [level, searchString]);

  const subject = useMemo(() => {
    if (!level) return undefined;
    return level.subjects.find((s) => s.id === subjectId) ?? level.subjects[0];
  }, [level, subjectId]);

  const setTopicOpen = useCallback((anchor: string, open: boolean) => {
    setOpenTopics((prev) => {
      if (prev.has(anchor) === open) return prev;
      const next = new Set(prev);
      if (open) next.add(anchor);
      else next.delete(anchor);
      return next;
    });
  }, []);

  if (!level || !subject) {
    return (
      <div className="resources-page">
        <p>
          That page doesn't exist. <Link href="/resources">Back to resources</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="resources-page">
      <div className="resources-topbar">
        <BackButton />
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/resources">Resources</Link>
          <span aria-hidden="true"> / </span>
          <span>{level.tag}</span>
        </nav>
        <SmartSearch onOpenSim={player.open} />
      </div>

      <ChineseNote />
      <section className="resources-hero">
        <p className="eyebrow">
          <span aria-hidden="true">{level.emoji}</span> {level.ages}
        </p>
        <h1>{level.name}</h1>
        <div className="prose">
          {level.overview.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <h2 className="resources-subheading">How to use these</h2>
        <ol className="how-to-use">
          {level.howToUse.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      {level.panels?.map((panel) => (
        <InfoPanel key={panel.id} panel={panel} highlighted={highlight === panel.id} />
      ))}

      <div className="subject-tabs" role="tablist" aria-label="Subjects">
        {level.subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === subject.id}
            className={`subject-tab ${s.id === subject.id ? "active" : ""}`}
            onClick={() => {
              setSubjectId(s.id);
              setOpenTopics(new Set());
            }}
            data-testid={`tab-subject-${s.id}`}
          >
            {s.name}
          </button>
        ))}
      </div>

      <SubjectView
        level={level}
        subject={subject}
        openTopics={openTopics}
        highlight={highlight}
        setTopicOpen={setTopicOpen}
        onOpenSim={player.open}
      />

      <p className="note">
        Links and descriptions were checked in December 2026. Paid resources are listed only where nothing free does
        the same job as well. Simulations are by PhET Interactive Simulations, University of Colorado Boulder.
      </p>
      <SimModal sim={player.sim} onClose={player.close} />
    </div>
  );
}
