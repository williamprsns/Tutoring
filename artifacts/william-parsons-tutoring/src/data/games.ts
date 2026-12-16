// Games and simulators built in lessons. Add one entry per game.
// A game appears on its level page, under its subject, inside the matching topic.
//
// To add a game:
//   1. Put the built game somewhere public (for example public/games/<slug>/index.html
//      in this site; link to /games/<slug>/index.html, since the host sends bare folder URLs to the home page).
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

export const games: Game[] = [
  {
    slug: "swim-splits",
    title: "Swim Splits",
    level: "11-plus",
    subject: "maths",
    topic: "Calculation",
    description: "Race a length of the pool by adding split times, turning seconds into minutes and working out pace.",
    url: "/games/swim-splits/index.html",
    emoji: "🏊",
    added: "2026-12-10",
  },
  {
    slug: "polygon-hunter",
    title: "Polygon Hunter",
    level: "11-plus",
    subject: "maths",
    topic: "Geometry",
    description: "Name the shape, find the missing angle and measure areas to reach the treasure.",
    url: "/games/polygon-hunter/index.html",
    emoji: "🔺",
    added: "2026-12-10",
  },
  {
    slug: "triangle-trek",
    title: "Triangle Trek",
    level: "11-plus",
    subject: "maths",
    topic: "Geometry",
    description: "Name every triangle, find its missing angles and spot when an isosceles triangle has two answers.",
    url: "/games/triangle-trek/index.html",
    emoji: "📐",
    added: "2026-12-15",
  },
  {
    slug: "letter-leap",
    title: "Letter Leap",
    level: "11-plus",
    subject: "english",
    topic: "Verbal reasoning",
    description: "Letter positions at speed: M is 13, count back from Z, backwards alphabets and letter codes.",
    url: "/games/letter-leap/index.html",
    emoji: "🔤",
    added: "2026-12-16",
  },
  {
    slug: "separation-station",
    title: "Separation Station",
    level: "11-plus",
    subject: "science",
    topic: "Materials and light",
    description: "Filter, evaporate, magnet or sieve? And is it transparent, translucent or opaque?",
    url: "/games/separation-station/index.html",
    emoji: "🧪",
    added: "2026-12-16",
  },
  {
    slug: "shape-shifter",
    title: "Shape Shifter",
    level: "11-plus",
    subject: "maths",
    topic: "Non-verbal reasoning",
    description: "Shape sequences, turning arrows, symmetry, dice and painted cubes: the ISEB non-verbal reasoning puzzles.",
    url: "/games/shape-shifter/index.html",
    emoji: "🧊",
    added: "2026-12-16",
  },
  {
    slug: "hockey-forces",
    title: "Hockey Forces",
    level: "11-plus",
    subject: "science",
    topic: "Forces and simple machines",
    description: "Push, pull, balance: work out the forces to dribble the ball into the goal.",
    url: "/games/hockey-forces/index.html",
    emoji: "🏑",
    added: "2026-12-10",
  },
  {
    slug: "fraction-cricket",
    title: "Fraction Cricket",
    level: "11-plus",
    subject: "maths",
    topic: "Fractions, decimals and percentages",
    description: "Score runs with fractions, decimals and percentages. Every right answer is a run.",
    url: "/games/fraction-cricket/index.html",
    emoji: "🏏",
    added: "2026-12-10",
  },
  {
    slug: "prime-time",
    title: "Prime Time",
    level: "11-plus",
    subject: "maths",
    topic: "Factors, multiples and primes",
    description: "Spot the primes, find common factors and multiples, and beat the clock.",
    url: "/games/prime-time/index.html",
    emoji: "⏱️",
    added: "2026-12-10",
  },
  {
    slug: "balance-scales",
    title: "Balance Scales",
    level: "11-plus",
    subject: "maths",
    topic: "Algebra",
    description: "Keep the scales level: solve each equation and check it balances.",
    url: "/games/balance-scales/index.html",
    emoji: "⚖️",
    added: "2026-12-10",
  },
  {
    slug: "pattern-breaker",
    title: "Pattern Breaker",
    level: "11-plus",
    subject: "reasoning",
    topic: "Verbal reasoning",
    description: "Crack sequences and secret codes to open the vault.",
    url: "/games/pattern-breaker/index.html",
    emoji: "🧩",
    added: "2026-12-10",
  },
  {
    slug: "pitch-perfect",
    title: "Pitch Perfect",
    level: "11-plus",
    subject: "science",
    description: "Pitch, loudness and the speed of sound: get every note right.",
    url: "/games/pitch-perfect/index.html",
    emoji: "🎵",
    added: "2026-12-10",
  },
  {
    slug: "recipe-relay",
    title: "Recipe Relay",
    level: "11-plus",
    subject: "maths",
    topic: "Ratio and proportion",
    description: "Share, scale and find the best buy to finish the bake.",
    url: "/games/recipe-relay/index.html",
    emoji: "🍪",
    added: "2026-12-10",
  },
  {
    slug: "boss-level",
    title: "Boss Level",
    level: "11-plus",
    subject: "maths",
    description: "Everything from the other thirteen games, mixed up: 30 right answers in 30 minutes to reach the castle.",
    url: "/games/boss-level/index.html",
    emoji: "👑",
    added: "2026-12-10",
  },
];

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
