import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_AGENT_ACTION_GRACE_MS,
  createAgentTabActionTracker,
  isNewTabUrl,
  shouldUngroupCreatedTab,
} from "../extension/tab-policy.js";

test("tracker is inactive when no agent action has started", () => {
  const tracker = createAgentTabActionTracker();
  assert.equal(tracker.isActive(101), false);
  assert.equal(tracker.isActive(null), false);
  assert.equal(tracker.isActive(undefined), false);
});

test("tracker stays active while in-flight and through the grace window", () => {
  let clock = 1000;
  const tracker = createAgentTabActionTracker({
    graceMs: DEFAULT_AGENT_ACTION_GRACE_MS,
    now: () => clock,
  });

  tracker.begin(42);
  assert.equal(tracker.isActive(42), true);
  assert.equal(tracker.isActive(43), false);

  clock += 10_000;
  assert.equal(tracker.isActive(42), true);

  tracker.end(42);
  assert.equal(tracker.isActive(42), true);

  clock += DEFAULT_AGENT_ACTION_GRACE_MS;
  assert.equal(tracker.isActive(42), true);

  clock += 1;
  assert.equal(tracker.isActive(42), false);
});

test("tracker handles overlapping actions on the same tab", () => {
  let clock = 500;
  const tracker = createAgentTabActionTracker({
    graceMs: 1000,
    now: () => clock,
  });

  tracker.begin(7);
  tracker.begin(7);
  tracker.end(7);

  clock += 5000;
  assert.equal(tracker.isActive(7), true);

  tracker.end(7);
  clock += 1000;
  assert.equal(tracker.isActive(7), true);

  clock += 1;
  assert.equal(tracker.isActive(7), false);
});

test("tracker clears tab state immediately on clear and supports zero graceMs", () => {
  let clock = 100;
  const tracker = createAgentTabActionTracker({
    graceMs: 0,
    now: () => clock,
  });

  tracker.begin(9);
  assert.equal(tracker.isActive(9), true);
  tracker.end(9);
  assert.equal(tracker.isActive(9), false);

  tracker.begin(10);
  tracker.clear(10);
  assert.equal(tracker.isActive(10), false);
});

test("isNewTabUrl matches browser new tab pages", () => {
  assert.equal(isNewTabUrl("chrome://newtab/"), true);
  assert.equal(isNewTabUrl("chrome://newtab"), true);
  assert.equal(isNewTabUrl("about:newtab"), true);
  assert.equal(isNewTabUrl("edge://newtab/"), true);
  assert.equal(isNewTabUrl("https://example.com"), false);
  assert.equal(isNewTabUrl("about:blank"), false);
});

test("shouldUngroupCreatedTab ungroups standalone New Tabs auto-placed in Quick BU group", () => {
  assert.equal(
    shouldUngroupCreatedTab(
      { pendingUrl: "chrome://newtab/" },
      { inQuickBuGroup: true, isAgentCreated: false, isAgentOpenerActive: false }
    ),
    true
  );

  // Even if Chrome/extension sets openerTabId on a newtab URL outside AI actions
  assert.equal(
    shouldUngroupCreatedTab(
      { openerTabId: 12, pendingUrl: "chrome://newtab/" },
      { inQuickBuGroup: true, isAgentCreated: false, isAgentOpenerActive: false }
    ),
    true
  );
});

test("shouldUngroupCreatedTab preserves agent tabs, normal user links, and non-Quick BU groups", () => {
  // Agent-created tab
  assert.equal(
    shouldUngroupCreatedTab(
      { url: "about:blank" },
      { inQuickBuGroup: true, isAgentCreated: true, isAgentOpenerActive: false }
    ),
    false
  );

  // Child tab opened during active AI action
  assert.equal(
    shouldUngroupCreatedTab(
      { openerTabId: 12, pendingUrl: "https://example.com/popup" },
      { inQuickBuGroup: true, isAgentCreated: false, isAgentOpenerActive: true }
    ),
    false
  );

  // Normal link manually clicked inside a Quick BU tab
  assert.equal(
    shouldUngroupCreatedTab(
      { openerTabId: 12, pendingUrl: "https://example.com/article" },
      { inQuickBuGroup: true, isAgentCreated: false, isAgentOpenerActive: false }
    ),
    false
  );

  // Non-Quick BU group is never touched
  assert.equal(
    shouldUngroupCreatedTab(
      { pendingUrl: "chrome://newtab/" },
      { inQuickBuGroup: false, isAgentCreated: false, isAgentOpenerActive: false }
    ),
    false
  );
});
