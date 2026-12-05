// Games and simulators built for lessons. Add one entry per game.
// Each game appears on its level's page, under its subject.
//
// To add a game:
//   1. Put the built game somewhere public (for example /games/<slug>/index.html
//      inside this site's public folder, or any hosted URL).
//   2. Add an entry below with the matching level and subject ids from resources.ts.

import type { LevelId } from "./resources";

export type Game = {
  slug: string;
  title: string;
  level: LevelId;
  /** Subject id from resources.ts, e.g. "maths", "physics". */
  subject: string;
  topic?: string;
  description: string;
  url: string;
  /** Who helped design it, e.g. a pupil's first name, if they're happy to be credited. */
  designedWith?: string;
  added: string; // ISO date
};

export const games: Game[] = [];

export function gamesFor(level: LevelId, subject?: string): Game[] {
  return games
    .filter((game) => game.level === level && (!subject || game.subject === subject))
    .sort((a, b) => b.added.localeCompare(a.added));
}
