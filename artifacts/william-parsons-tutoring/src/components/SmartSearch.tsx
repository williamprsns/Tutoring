import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useLocation } from "wouter";
import { search, type DocType, type SearchResult } from "@/lib/search";

const GROUPS: { type: DocType; label: string; icon: string }[] = [
  { type: "topic", label: "Topics", icon: "📍" },
  { type: "paper", label: "Papers and worksheets (PDF)", icon: "📄" },
  { type: "sim", label: "Simulations", icon: "🧪" },
  { type: "game", label: "Games", icon: "🎮" },
  { type: "resource", label: "Websites and books", icon: "🔗" },
  { type: "advice", label: "Advice", icon: "💡" },
  { type: "subject", label: "Subjects", icon: "📚" },
  { type: "level", label: "Levels", icon: "🎓" },
];
const GROUP_INFO = Object.fromEntries(GROUPS.map((g) => [g.type, g])) as Record<DocType, (typeof GROUPS)[number]>;

const SUGGESTIONS = ["fractions", "TMUA 2023", "Eton entry", "circuits", "integration", "KS2 SATs", "projectile"];

function actionLabel(result: SearchResult): string {
  if (result.type === "sim") return "Play";
  if (result.type === "paper") return "Open PDF ↗";
  if (result.external) return "Open ↗";
  return "Go";
}

type Props = {
  onOpenSim: (slug: string, title: string, tryThis: string) => void;
  autoFocus?: boolean;
};

export function SmartSearch({ onOpenSim, autoFocus }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [, setLocation] = useLocation();
  const listId = useId();

  // Results ordered by group (groups ranked by their best match), then score.
  const ordered = useMemo(() => {
    const results = search(query, 30);
    const byType = new Map<DocType, SearchResult[]>();
    for (const r of results) {
      const list = byType.get(r.type) ?? [];
      if (list.length < 6) list.push(r);
      byType.set(r.type, list);
    }
    const groups = [...byType.entries()].sort((a, b) => b[1][0].score - a[1][0].score);
    return groups.flatMap(([, list]) => list);
  }, [query]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (event.key === "/" && !typing) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onClick = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => {
    const el = document.getElementById(`${listId}-opt-${active}`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  function choose(result: SearchResult | undefined) {
    if (!result) return;
    setOpen(false);
    if (result.type === "sim" && result.simSlug) {
      onOpenSim(result.simSlug, result.title, result.body);
      return;
    }
    if (result.external) {
      window.open(result.href, "_blank", "noopener,noreferrer");
      return;
    }
    setQuery("");
    setLocation(result.href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(ordered.length - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(ordered[active]);
    } else if (event.key === "Escape") {
      if (query) setQuery("");
      else {
        setOpen(false);
        inputRef.current?.blur();
      }
    }
  }

  const showPanel = open;
  let lastType: DocType | null = null;

  return (
    <div className="smart-search" ref={boxRef}>
      <label className="smart-search-field">
        <span className="smart-search-icon" aria-hidden="true">
          🔍
        </span>
        <span className="visually-hidden">Search resources</span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          autoFocus={autoFocus}
          placeholder="Search topics, past papers, simulations or advice…"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={ordered.length ? `${listId}-opt-${active}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          data-testid="input-search"
        />
        <kbd className="smart-search-kbd" aria-hidden="true">
          /
        </kbd>
      </label>

      {showPanel ? (
        <div className="smart-search-panel" data-testid="search-panel">
          {query.trim() === "" ? (
            <div className="smart-search-suggest">
              <span>Try</span>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip"
                  onClick={() => {
                    setQuery(s);
                    inputRef.current?.focus();
                  }}
                  data-testid={`chip-${s}`}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : ordered.length === 0 ? (
            <p className="smart-search-empty" data-testid="search-empty">
              Nothing matches “{query}”. Try a topic name, an exam (TMUA, KS2 SATs) or a year.
            </p>
          ) : (
            <ul className="smart-search-results" id={listId} role="listbox" aria-label="Search results">
              {ordered.map((result, index) => {
                const heading = result.type !== lastType ? GROUP_INFO[result.type] : null;
                lastType = result.type;
                return (
                  <li key={result.id} role="presentation">
                    {heading ? (
                      <div className="smart-search-group" role="presentation">
                        <span aria-hidden="true">{heading.icon}</span> {heading.label}
                      </div>
                    ) : null}
                    <div
                      id={`${listId}-opt-${index}`}
                      role="option"
                      aria-selected={index === active}
                      className={`smart-search-option ${index === active ? "active" : ""}`}
                      onMouseEnter={() => setActive(index)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(result)}
                      data-testid="search-result"
                      data-type={result.type}
                    >
                      <span className="smart-search-text">
                        <span className="smart-search-title">{result.title}</span>
                        <span className="smart-search-context">{result.context}</span>
                      </span>
                      <span className="smart-search-action">{actionLabel(result)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
