import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  getBundledSkillDir,
  getSkillStatus,
  installSkill,
  uninstallSkill,
} from "../src/skill.mjs";
import { runCli } from "../src/cli.mjs";

test("installSkill, getSkillStatus, and uninstallSkill manage symlinks across detected agent dirs", () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "quick-bu-skill-test-"));
  const fakeHome = path.join(workDir, "home");

  try {
    fs.mkdirSync(path.join(fakeHome, ".gemini", "antigravity-cli", "skills"), {
      recursive: true,
    });

    const sourceDir = getBundledSkillDir();
    const installed = installSkill({ sourceDir, homeDir: fakeHome });
    assert.equal(installed.linked.length, 2);

    const universal = path.join(fakeHome, ".agents", "skills", "quick-bu");
    const agy = path.join(fakeHome, ".gemini", "antigravity-cli", "skills", "quick-bu");
    assert.equal(fs.readlinkSync(universal), sourceDir);
    assert.equal(fs.readlinkSync(agy), sourceDir);

    const status = getSkillStatus({ sourceDir, homeDir: fakeHome });
    assert.equal(status.bundled, true);
    assert.equal(status.targets.length, 2);
    assert.ok(status.targets.every((t) => t.installed && t.upToDate));

    const removed = uninstallSkill({ homeDir: fakeHome });
    assert.equal(removed.removed.length, 2);
    assert.equal(fs.existsSync(universal), false);
    assert.equal(fs.existsSync(agy), false);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test("CLI skill subcommands support custom --target", async () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "quick-bu-skill-cli-test-"));
  const customSkillsDir = path.join(workDir, "custom-skills");

  try {
    const out = [];
    const io = { out: (msg) => out.push(msg), err: () => {} };

    const code1 = await runCli(["skill", "install", "--target", customSkillsDir], io);
    assert.equal(code1, 0);
    const dest = path.join(customSkillsDir, "quick-bu");
    assert.equal(fs.readlinkSync(dest), getBundledSkillDir());

    out.length = 0;
    const code2 = await runCli(["skill", "status", "--target", customSkillsDir, "--json"], io);
    assert.equal(code2, 0);
    const status = JSON.parse(out.join("\n"));
    assert.equal(status.targets[0].path, dest);
    assert.equal(status.targets[0].upToDate, true);

    out.length = 0;
    const code3 = await runCli(["skill", "uninstall", "--target", customSkillsDir], io);
    assert.equal(code3, 0);
    assert.equal(fs.existsSync(dest), false);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});
