export const DEFAULT_AGENT_ACTION_GRACE_MS = 2500;

const NEW_TAB_URLS = new Set([
  "chrome://newtab",
  "chrome://newtab/",
  "about:newtab",
  "edge://newtab",
  "edge://newtab/",
]);

export function isNewTabUrl(url) {
  const normalized = String(url || "").trim().toLowerCase();
  return NEW_TAB_URLS.has(normalized);
}

/**
 * Decide whether a newly created tab that Chrome placed inside a Quick BU tab
 * group should be automatically ungrouped so user-opened New Tabs (e.g. clicking
 * the `+` button or pressing Cmd+T while a Quick BU tab is active) do not pollute
 * the AI session group.
 *
 * - Agent-created tabs and child tabs opened during an active agent action stay
 *   in the Quick BU group.
 * - Normal links manually opened from inside a Quick BU tab (`openerTabId != null`
 *   with a non-newtab URL) are left in the group.
 * - Standalone New Tabs (`openerTabId == null`) or New Tab URLs opened outside
 *   an active agent action are ungrouped.
 *
 * @param {{ openerTabId?: number | null, pendingUrl?: string, url?: string }} tab
 * @param {{ inQuickBuGroup: boolean, isAgentCreated?: boolean, isAgentOpenerActive?: boolean }} ctx
 * @returns {boolean}
 */
export function shouldUngroupCreatedTab(tab, ctx) {
  if (!ctx?.inQuickBuGroup) return false;
  if (ctx.isAgentCreated) return false;
  if (tab?.openerTabId == null) return true;
  if (ctx.isAgentOpenerActive) return false;
  return isNewTabUrl(tab.pendingUrl || tab.url);
}

/**
 * Tracks tabs currently executing an agent-initiated interaction (plus a short
 * post-action grace window) so `chrome.tabs.onCreated` only adopts child tabs
 * and restores focus for agent-triggered popups/links, never for manual user
 * navigation inside a Quick BU tab group.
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
