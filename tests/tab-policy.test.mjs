import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_AGENT_ACTION_GRACE_MS,
  DEFAULT_IGNORED_ACTIVATION_TTL_MS,
  createAgentTabActionTracker,
  createWindowFocusTracker,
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

test("windowFocusTracker restores unmanaged tab when user is outside Quick BU", () => {
  const tracker = createWindowFocusTracker();
  tracker.recordActivation(1, 10, false);

  assert.equal(tracker.getRestoreTabId(1, 20), 10);
  assert.equal(tracker.getRestoreTabId(1, 10), null);
  assert.equal(tracker.getRestoreTabId(2, 20), null);
});

test("windowFocusTracker does not bounce back to old unmanaged tab when user is watching a Quick BU tab", () => {
  const tracker = createWindowFocusTracker();

  // User starts on unmanaged tab 10, then clicks into Quick BU tab 11 to watch AI
  tracker.recordActivation(1, 10, false);
  assert.equal(tracker.getRestoreTabId(1, 12), 10);

  tracker.recordActivation(1, 11, true);
  assert.equal(tracker.getRestoreTabId(1, 12), null);

  // User returns to unmanaged tab 13 -> restore resumes for future background AI popups
  tracker.recordActivation(1, 13, false);
  assert.equal(tracker.getRestoreTabId(1, 14), 13);
});

test("windowFocusTracker ignores one-shot agent popup activation and expires after TTL", () => {
  let clock = 1000;
  const tracker = createWindowFocusTracker({
    ignoreTtlMs: DEFAULT_IGNORED_ACTIVATION_TTL_MS,
    now: () => clock,
  });

  tracker.recordActivation(1, 10, false);
  tracker.ignoreNextActivation(20);

  // First activation of agent-opened tab 20 is ignored
  assert.equal(tracker.consumeIgnoredActivation(20), true);
  // Subsequent manual click on tab 20 is not ignored
  assert.equal(tracker.consumeIgnoredActivation(20), false);

  // Unconsumed ignored activation expires after TTL
  tracker.ignoreNextActivation(21);
  clock += DEFAULT_IGNORED_ACTIVATION_TTL_MS + 1;
  assert.equal(tracker.consumeIgnoredActivation(21), false);
});

test("windowFocusTracker seeds initial state without overwriting live activations and cleans up closed tabs", () => {
  const tracker = createWindowFocusTracker();

  tracker.seedActivation(1, 10, false);
  assert.equal(tracker.getRestoreTabId(1, 20), 10);

  // Live activation takes precedence over later seed
  tracker.recordActivation(2, 30, true);
  tracker.seedActivation(2, 31, false);
  assert.equal(tracker.getRestoreTabId(2, 40), null);

  // Closing tracked tab clears only that window's entry
  tracker.clearTab(10);
  assert.equal(tracker.getRestoreTabId(1, 20), null);

  // Closing unrelated tab keeps current window state intact
  tracker.recordActivation(1, 15, false);
  tracker.clearTab(99);
  assert.equal(tracker.getRestoreTabId(1, 20), 15);
});
