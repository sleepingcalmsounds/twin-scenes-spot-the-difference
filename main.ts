// main.ts — packaging entry point.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json describing the submission. The dossier builder itself is
// provided by the competition kit in vendor/makefun-game.ts.

import { buildDossier } from "./vendor/makefun-game.ts";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoDir = dirname(fileURLToPath(import.meta.url));
const gameDir = join(repoDir, "game");
const screenshotsDir = join(repoDir, "screenshots");
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Clear the output directory's contents but keep the directory itself:
// it may be a mount point owned by the packaging harness.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

cpSync(gameDir, join(outputDir, "game"), { recursive: true });
if (existsSync(screenshotsDir)) {
  cpSync(screenshotsDir, join(outputDir, "screenshots"), { recursive: true });
}

writeFileSync(
  join(outputDir, "dossier.json"),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  }),
);

console.log(`Packaged Twin Scenes into ${outputDir}`);
