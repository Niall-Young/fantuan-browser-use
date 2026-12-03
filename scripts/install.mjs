#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureSymlink, getBundledSkillDir, installSkill } from "../src/skill.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const BIN_SRC = path.join(REPO_ROOT, "bin", "quick-bu");
const SKILL_SRC = getBundledSkillDir(REPO_ROOT);
const EXT_DIR = path.join(REPO_ROOT, "extension");

// 1. Ensure CLI is executable and symlinked into ~/.local/bin
fs.chmodSync(BIN_SRC, 0o755);
const localBin = path.join(os.homedir(), ".local", "bin", "quick-bu");
ensureSymlink(BIN_SRC, localBin);
console.log(`Linked CLI:   ${localBin} -> ${BIN_SRC}`);

// 2. Link bundled Skill into universal ~/.agents/skills and detected agent skill dirs
const { linked } = installSkill({ sourceDir: SKILL_SRC });
for (const dest of linked) {
  console.log(`Linked Skill: ${dest} -> ${SKILL_SRC}`);
}

console.log(`
Next step (one-time Chrome setup):
  1. Open chrome://extensions in Chrome
  2. Enable "Developer mode" (top right)
  3. Click "Load unpacked" and select:
     ${EXT_DIR}
  4. Verify connection:
     quick-bu status
`);
