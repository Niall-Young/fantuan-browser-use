import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = path.resolve(__dirname, "..");

export const SKILL_NAME = "quick-bu";

export function getBundledSkillDir(rootDir = PACKAGE_ROOT) {
  return path.join(path.resolve(rootDir), "skill", SKILL_NAME);
}

export function ensureSymlink(target, linkPath) {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  try {
    const stat = fs.lstatSync(linkPath);
    if (stat.isSymbolicLink() || stat.isFile()) {
      fs.unlinkSync(linkPath);
    } else if (stat.isDirectory()) {
      fs.rmSync(linkPath, { recursive: true, force: true });
    }
  } catch {
    // does not exist
  }
  fs.symlinkSync(target, linkPath);
}

export function getSkillTargetDirs({ homeDir = os.homedir(), targets } = {}) {
  const result = [];
  const seen = new Set();

  const add = (dest) => {
    const resolved = path.resolve(dest);
    if (!seen.has(resolved)) {
      seen.add(resolved);
      result.push(resolved);
    }
  };

  if (Array.isArray(targets) && targets.length > 0) {
    for (const raw of targets) {
      if (!raw) continue;
      const expanded = raw.startsWith("~/")
        ? path.join(homeDir, raw.slice(2))
        : raw;
      const resolved = path.resolve(expanded);
      add(
        path.basename(resolved) === SKILL_NAME
          ? resolved
          : path.join(resolved, SKILL_NAME)
      );
    }
    return result;
  }

  // Universal Agent Skills directory (Codex / Claude Code / Orca / etc.)
  add(path.join(homeDir, ".agents", "skills", SKILL_NAME));

  // Optional agent-specific skill directories, linked only when present
  const optionalParents = [
    path.join(homeDir, ".gemini", "antigravity-cli", "skills"),
    path.join(homeDir, ".claude", "skills"),
    path.join(homeDir, ".codex", "skills"),
    path.join(homeDir, ".cursor", "skills"),
  ];

  for (const parent of optionalParents) {
    if (fs.existsSync(parent)) {
      add(path.join(parent, SKILL_NAME));
    }
  }

  return result;
}

export function installSkill({ sourceDir, homeDir = os.homedir(), targets } = {}) {
  const resolvedSource = path.resolve(sourceDir || getBundledSkillDir());
  const skillFile = path.join(resolvedSource, "SKILL.md");
  if (!fs.existsSync(skillFile)) {
    throw new Error(`Bundled Skill not found at ${skillFile}`);
  }

  const dests = getSkillTargetDirs({ homeDir, targets });
  const linked = [];
  for (const dest of dests) {
    ensureSymlink(resolvedSource, dest);
    linked.push(dest);
  }

  return {
    sourceDir: resolvedSource,
    linked,
  };
}

export function getSkillStatus({ sourceDir, homeDir = os.homedir(), targets } = {}) {
  const resolvedSource = path.resolve(sourceDir || getBundledSkillDir());
  const bundled = fs.existsSync(path.join(resolvedSource, "SKILL.md"));
  const dests = getSkillTargetDirs({ homeDir, targets });

  const entries = dests.map((dest) => {
    try {
      const stat = fs.lstatSync(dest);
      if (stat.isSymbolicLink()) {
        const rawTarget = fs.readlinkSync(dest);
        const resolvedTarget = path.resolve(path.dirname(dest), rawTarget);
        return {
          path: dest,
          installed: fs.existsSync(path.join(dest, "SKILL.md")),
          isSymlink: true,
          linkTarget: resolvedTarget,
          upToDate: resolvedTarget === resolvedSource,
        };
      }
      return {
        path: dest,
        installed: fs.existsSync(path.join(dest, "SKILL.md")),
        isSymlink: false,
        linkTarget: null,
        upToDate: false,
      };
    } catch {
      return {
        path: dest,
        installed: false,
        isSymlink: false,
        linkTarget: null,
        upToDate: false,
      };
    }
  });

  return {
    sourceDir: resolvedSource,
    bundled,
    targets: entries,
  };
}

export function uninstallSkill({ homeDir = os.homedir(), targets } = {}) {
  const dests = getSkillTargetDirs({ homeDir, targets });
  const removed = [];

  for (const dest of dests) {
    try {
      const stat = fs.lstatSync(dest);
      if (stat.isSymbolicLink() || stat.isFile()) {
        fs.unlinkSync(dest);
      } else if (stat.isDirectory()) {
        fs.rmSync(dest, { recursive: true, force: true });
      }
      removed.push(dest);
    } catch {
      // does not exist
    }
  }

  return { removed };
}
