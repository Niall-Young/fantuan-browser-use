export const DEFAULT_AGENT_ACTION_GRACE_MS = 2500;

/**
 * Tracks tabs currently executing an agent-initiated interaction (plus a short
 * post-action grace window) so `chrome.tabs.onCreated` only adopts child tabs
 * and restores focus for agent-triggered popups/links, never for manual user
 * navigation inside a Fantuan tab group.
 *
 * @param {{ graceMs?: number, now?: () => number }} [options]
 */
export function createAgentTabActionTracker(options = {}) {
  const graceMs =
    typeof options.graceMs === "number" && options.graceMs >= 0
      ? options.graceMs
      : DEFAULT_AGENT_ACTION_GRACE_MS;
  const now = typeof options.now === "function" ? options.now : () => Date.now();
  const entries = new Map(); // tabId -> { inFlight: number, graceUntil: number }

  function begin(tabId) {
    if (tabId == null) return;
    const entry = entries.get(tabId) || { inFlight: 0, graceUntil: 0 };
    entry.inFlight += 1;
    entry.graceUntil = 0;
    entries.set(tabId, entry);
  }

  function end(tabId) {
    if (tabId == null) return;
    const entry = entries.get(tabId);
    if (!entry) return;
    entry.inFlight = Math.max(0, entry.inFlight - 1);
    if (entry.inFlight === 0) {
      if (graceMs > 0) {
        entry.graceUntil = now() + graceMs;
      } else {
        entries.delete(tabId);
      }
    }
  }

  function isActive(tabId) {
    if (tabId == null) return false;
    const entry = entries.get(tabId);
    if (!entry) return false;
    if (entry.inFlight > 0) return true;
    if (now() <= entry.graceUntil) return true;
    entries.delete(tabId);
    return false;
  }

  function clear(tabId) {
    if (tabId == null) return;
    entries.delete(tabId);
  }

  return { begin, end, isActive, clear };
}
