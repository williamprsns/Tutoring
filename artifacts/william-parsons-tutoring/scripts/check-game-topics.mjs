// Checks that GAME_TOPICS in src/portal/data.ts matches what each game really asks (public/games/generators.js).
// Run: node scripts/check-game-topics.mjs
import fs from "node:fs";
import vm from "node:vm";
const ctx = { window: {}, Math, String, Number, Object, Array, Set, JSON };
vm.runInNewContext(fs.readFileSync("public/games/generators.js", "utf8"), ctx);
const { TutorQuestions: G, TutorQuestionSets: S } = ctx.window;
const src = fs.readFileSync("src/portal/data.ts", "utf8");
const block = src.slice(src.indexOf("export const GAME_TOPICS"), src.indexOf('GAME_TOPICS["boss-level"]'));
let bad = 0;
for (const [slug, makers] of Object.entries(S)) {
  if (slug === "boss-level") continue;
  const real = [...new Set(makers.map((k) => G[k]().topic))].sort();
  const m = block.match(new RegExp(`"${slug}": \\[([^\\]]*)\\]`));
  const listed = m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]).sort() : [];
  if (real.join() !== listed.join()) { bad++; console.log(`✗ ${slug}: game asks ${real.join(", ")}; data.ts lists ${listed.join(", ")}`); }
  else console.log(`✓ ${slug}: ${real.join(", ")}`);
}
process.exit(bad ? 1 : 0);
