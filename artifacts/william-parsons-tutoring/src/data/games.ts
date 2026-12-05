// Games and simulators built in lessons. Add one entry per game.
// A game appears on its level page, under its subject, inside the matching topic.
//
// To add a game:
//   1. Put the built game somewhere public (for example public/games/<slug>/index.html
//      in this site, which is served at /games/<slug>/, or any hosted URL).
//   2. Add an entry below. `topic` must match the topic name in resources.ts exactly
//      (e.g. "Fractions, decimals and percentages"). Leave it out to show the game
//      at subject level.

import type { LevelId } from "./resources";

export type Game = {
  slug: string;
  title: string;
  level: LevelId;
  /** Subject id from resources.ts, e.g. "maths", "physics". */
  subject: string;
  /** Topic name from resources.ts. */
  topic?: string;
  description: string;
  url: string;
  /** Who helped design it, e.g. a pupil's first name, if they're happy to be credited. */
  designedWith?: string;
  /** Optional emoji shown on the game card. */
  emoji?: string;
  added: string; // ISO date
};

export const games: Game[] = [];

export function gamesFor(level: LevelId, subject?: string, topic?: string): Game[] {
  return games
    .filter(
      (game) =>
        game.level === level &&
        (!subject || game.subject === subject) &&
        (topic === undefined || game.topic === topic),
    )
    .sort((a, b) => b.added.localeCompare(a.added));
}
