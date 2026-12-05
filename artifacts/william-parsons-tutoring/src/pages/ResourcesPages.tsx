import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { getLevel, levels, type Level, type Resource, type Subject } from "@/data/resources";
import { games, gamesFor } from "@/data/games";

function countResources(level: Level): number {
  const urls = new Set<string>();
  for (const subject of level.subjects) {
    subject.core.forEach((r) => urls.add(r.url));
    subject.topics.forEach((t) => t.links?.forEach((r) => urls.add(r.url)));
  }
  return urls.size;
}

function costLabel(cost: Resource["cost"]): string {
  if (cost === "free") return "Free";
  if (cost === "paid") return "Paid";
  return "Free + paid";
}

function ResourceTile({ resource }: { resource: Resource }) {
  return (
    <a
      className={`resource-tile ${resource.myPick ? "my-pick" : ""}`}
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={`link-resource-${resource.name}`}
    >
      <span className="resource-meta">
        <span className="resource-kind">{resource.kind}</span>
        <span className="resource-cost">{costLabel(resource.cost)}</span>
        {resource.myPick ? <span className="resource-pick">What I used</span> : null}
      </span>
      <span className="resource-name">
        {resource.name} <span aria-hidden="true">↗</span>
      </span>
      {resource.by ? <span className="resource-by">{resource.by}</span> : null}
      <span className="resource-note">{resource.note}</span>
    </a>
  );
}

function ResourceLine({ resource }: { resource: Resource }) {
  return (
    <li className="resource-line">
      <a href={resource.url} target="_blank" rel="noopener noreferrer">
        {resource.name}
      </a>
      <span className="resource-line-note"> · {resource.note}</span>
    </li>
  );
}

function GamesPanel({ level, subject }: { level: Level; subject: Subject }) {
  const list = gamesFor(level.id, subject.id);
  return (
    <section className="games-panel" aria-labelledby={`games-${subject.id}`}>
      <h3 id={`games-${subject.id}`} className="resources-subheading">
        Games from lessons
      </h3>
      {list.length === 0 ? (
        <p className="games-empty">
          After lessons I build small games on what we covered, designed with the student, to play between
          sessions. The {subject.name.toLowerCase()} games for this level will appear here.
        </p>
      ) : (
        <div className="tile-grid">
          {list.map((game) => (
            <a
              key={game.slug}
              className="resource-tile game-tile"
              href={game.url}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={`link-game-${game.slug}`}
            >
              <span className="resource-meta">
                <span className="resource-kind">game</span>
                {game.topic ? <span className="resource-cost">{game.topic}</span> : null}
              </span>
              <span className="resource-name">
                {game.title} <span aria-hidden="true">↗</span>
              </span>
              <span className="resource-note">{game.description}</span>
              {game.designedWith ? (
                <span className="resource-by">Designed with {game.designedWith}</span>
              ) : null}
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

function SubjectView({ level, subject }: { level: Level; subject: Subject }) {
  return (
    <div className="subject-view">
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
      <div className="topic-list">
        {subject.topics.map((topic) => (
          <details className="topic" key={topic.name}>
            <summary>
              <span className="topic-name">{topic.name}</span>
              {topic.links?.length ? <span className="topic-count">{topic.links.length}</span> : null}
            </summary>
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
          </details>
        ))}
      </div>

      <GamesPanel level={level} subject={subject} />
    </div>
  );
}

export function ResourcesHome() {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Study resources | William Parsons";
  }, []);
  return (
    <div className="resources-page">
      <section className="resources-hero">
        <p className="eyebrow">Resources</p>
        <h1>Study resources</h1>
        <p className="resources-lede">
          The resources I'd point any student to, sorted by stage, subject and topic. Where I used something heavily
          myself, it's marked. Every link goes to the people who made it, and I'm not affiliated with any of them.
        </p>
      </section>
      <div className="level-grid">
        {levels.map((level) => {
          const gameCount = games.filter((g) => g.level === level.id).length;
          return (
            <Link key={level.id} href={`/resources/${level.id}`} className="level-tile" data-testid={`link-level-${level.id}`}>
              <span className="level-tag">{level.tag}</span>
              <span className="level-name">{level.name}</span>
              <span className="level-ages">{level.ages}</span>
              <span className="level-summary">{level.summary}</span>
              <span className="level-stats">
                {level.subjects.length} {level.subjects.length === 1 ? "subject" : "subjects"} · {countResources(level)}{" "}
                resources{gameCount ? ` · ${gameCount} games` : ""}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function LevelPage() {
  const params = useParams<{ level: string }>();
  const level = getLevel(params.level ?? "");
  const [subjectId, setSubjectId] = useState<string | undefined>(undefined);

  useEffect(() => {
    setSubjectId(undefined);
    window.scrollTo(0, 0);
    if (level) document.title = `${level.name} resources | William Parsons`;
  }, [level]);

  const subject = useMemo(() => {
    if (!level) return undefined;
    return level.subjects.find((s) => s.id === subjectId) ?? level.subjects[0];
  }, [level, subjectId]);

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
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/resources">Resources</Link>
        <span aria-hidden="true"> / </span>
        <span>{level.tag}</span>
      </nav>

      <section className="resources-hero">
        <p className="eyebrow">{level.ages}</p>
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

      <div className="subject-tabs" role="tablist" aria-label="Subjects">
        {level.subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === subject.id}
            className={`subject-tab ${s.id === subject.id ? "active" : ""}`}
            onClick={() => setSubjectId(s.id)}
            data-testid={`tab-subject-${s.id}`}
          >
            {s.name}
          </button>
        ))}
      </div>

      <SubjectView level={level} subject={subject} />

      <p className="note">
        Links and descriptions were checked in December 2026. Paid resources are listed only where nothing free does
        the same job as well.
      </p>
    </div>
  );
}
