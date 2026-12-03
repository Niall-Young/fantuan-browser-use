export const CURSOR_OVERLAY_ID = "__quick_bu_ai_cursor__";
export const DEFAULT_SHOW_CURSOR = true;

/**
 * Normalize persisted/incoming `showCursor` preference.
 * Defaults to `true` when unset or non-boolean.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function normalizeShowCursor(value) {
  return typeof value === "boolean" ? value : DEFAULT_SHOW_CURSOR;
}

/**
 * Build a self-contained JS expression (for CDP `Runtime.evaluate`) that renders
 * and animates a persistent, non-interactive rounded AI cursor arrow + click
 * ripple inside a Shadow DOM overlay on the target page.
 *
 * - `action: "idle"`: mounts and shows the cursor at a resting position if not
 *   already visible (no-op if already present).
 * - `action: "hover"`: smoothly glides the cursor to `(x, y)`.
 * - `action: "click"`: glides to `(x, y)` and plays a press + ripple animation.
 *
 * @param {{ x?: number, y?: number, action?: "click" | "hover" | "idle", clickCount?: number }} [opts]
 * @returns {string}
 */
export function buildCursorActionExpression({
  x,
  y,
  action = "click",
  clickCount = 1,
} = {}) {
  const hasCoords =
    typeof x === "number" &&
    Number.isFinite(x) &&
    typeof y === "number" &&
    Number.isFinite(y);
  const safeX = hasCoords ? Math.round(x) : null;
  const safeY = hasCoords ? Math.round(y) : null;
  const safeAction =
    action === "hover" || action === "idle" ? action : "click";
  const safeClickCount = Math.max(1, Math.min(3, Number(clickCount) || 1));

  return `(() => {
    const HOST_ID = ${JSON.stringify(CURSOR_OVERLAY_ID)};
    const rawX = ${safeX === null ? "null" : safeX};
    const rawY = ${safeY === null ? "null" : safeY};
    const action = ${JSON.stringify(safeAction)};
    const clickCount = ${safeClickCount};

    const mountTarget = document.documentElement || document.body;
    if (!mountTarget) return false;

    const fallbackX = Math.max(48, Math.round((window.innerWidth || 1280) * 0.5));
    const fallbackY = Math.max(48, Math.round((window.innerHeight || 800) * 0.35));
    const x = rawX === null ? fallbackX : rawX;
    const y = rawY === null ? fallbackY : rawY;

    let host = document.getElementById(HOST_ID);
    let state = window.__quickBuCursorState__;

    if (!host || !host.shadowRoot) {
      host?.remove();
      host = document.createElement("div");
      host.id = HOST_ID;
      host.setAttribute("aria-hidden", "true");
      host.style.cssText =
        "position:fixed;inset:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:2147483647;";

      const shadow = host.attachShadow({ mode: "open" });
      shadow.innerHTML = \`
        <style>
          :host {
            all: initial;
            position: fixed;
            inset: 0;
            width: 0;
            height: 0;
            overflow: visible;
            pointer-events: none;
            z-index: 2147483647;
          }
          .cursor {
            position: fixed;
            left: 0;
            top: 0;
            pointer-events: none;
            opacity: 0;
            will-change: transform, opacity;
            transition:
              transform 220ms cubic-bezier(0.23, 1, 0.32, 1),
              opacity 180ms ease-out;
          }
          .cursor.visible {
            opacity: 1;
          }
          .cursor-inner {
            position: relative;
            margin-left: -4px;
            margin-top: -4px;
            transform-origin: 4px 4px;
            transition: transform 130ms cubic-bezier(0.23, 1, 0.32, 1);
            filter: drop-shadow(0 4px 10px rgba(15, 23, 42, 0.2)) drop-shadow(0 1px 3px rgba(15, 23, 42, 0.12));
          }
          .cursor.pressing .cursor-inner {
            transform: scale(0.86);
          }
          .arrow {
            display: block;
            width: 28px;
            height: 28px;
            overflow: visible;
          }
          .ripple {
            position: fixed;
            left: 0;
            top: 0;
            width: 28px;
            height: 28px;
            margin-left: -14px;
            margin-top: -14px;
            border-radius: 999px;
            border: 1.5px solid #3b82f6;
            background: rgba(59, 130, 246, 0.14);
            pointer-events: none;
            will-change: transform, opacity;
            animation: quick-bu-ripple 420ms cubic-bezier(0.23, 1, 0.32, 1) forwards;
          }
          @keyframes quick-bu-ripple {
            0% {
              transform: translate3d(var(--rx), var(--ry), 0) scale(0.35);
              opacity: 0.92;
            }
            100% {
              transform: translate3d(var(--rx), var(--ry), 0) scale(1.9);
              opacity: 0;
            }
          }
          @media (prefers-reduced-motion: reduce) {
            .cursor {
              transition: opacity 150ms ease;
            }
            .cursor-inner {
              transition: none;
            }
            .ripple {
              animation: none;
              opacity: 0;
            }
          }
        </style>
        <div class="cursor">
          <div class="cursor-inner">
            <svg class="arrow" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="quick-bu-arrow-grad" x1="4" y1="3" x2="25" y2="26" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#60a5fa" />
                  <stop offset="50%" stop-color="#3b82f6" />
                  <stop offset="100%" stop-color="#2563eb" />
                </linearGradient>
              </defs>
              <path
                d="M 4.4 8.2 C 3.3 4.6 5.5 2.7 9.0 4.3 L 23.4 11.0 C 27.0 12.7 26.6 17.4 22.6 17.8 Q 15.2 16.8 14.6 24.0 C 14.2 27.8 9.8 28.2 8.6 24.4 Z"
                fill="url(#quick-bu-arrow-grad)"
                stroke="#ffffff"
                stroke-width="2.2"
                stroke-linejoin="round"
                stroke-linecap="round"
              />
            </svg>
          </div>
        </div>
      \`;

      mountTarget.appendChild(host);
      state = {
        visible: false,
        x,
        y,
        pressTimer: null,
      };
      window.__quickBuCursorState__ = state;
    }

    const shadow = host.shadowRoot;
    const cursorEl = shadow.querySelector(".cursor");
    if (!cursorEl) return false;

    if (!state) {
      state = { visible: false, x, y, pressTimer: null };
      window.__quickBuCursorState__ = state;
    }

    // For idle presence, keep the cursor wherever it already is once visible.
    if (action === "idle" && state.visible) {
      return true;
    }

    if (state.pressTimer) {
      clearTimeout(state.pressTimer);
      state.pressTimer = null;
    }

    // Snap into place before fading in when previously hidden so the cursor
    // doesn't fly across the screen from (0, 0).
    if (!state.visible) {
      cursorEl.style.transition = "none";
      cursorEl.style.transform = "translate3d(" + x + "px, " + y + "px, 0) scale(0.94)";
      void cursorEl.offsetWidth;
      cursorEl.style.transition = "";
    }

    cursorEl.style.transform = "translate3d(" + x + "px, " + y + "px, 0) scale(1)";
    cursorEl.classList.add("visible");
    state.visible = true;
    state.x = x;
    state.y = y;

    if (action === "click") {
      cursorEl.classList.add("pressing");
      state.pressTimer = setTimeout(() => {
        cursorEl.classList.remove("pressing");
        state.pressTimer = null;
      }, 130);

      for (let i = 0; i < clickCount; i++) {
        setTimeout(() => {
          const ripple = document.createElement("div");
          ripple.className = "ripple";
          ripple.style.setProperty("--rx", x + "px");
          ripple.style.setProperty("--ry", y + "px");
          shadow.appendChild(ripple);
          setTimeout(() => ripple.remove(), 460);
        }, i * 90);
      }
    }

    return true;
  })()`;
}

/**
 * Build a JS expression to temporarily hide or restore the cursor overlay
 * (used around screenshots so the virtual arrow doesn't pollute captures).
 *
 * @param {boolean} visible
 * @returns {string}
 */
export function buildCursorVisibilityExpression(visible) {
  const val = visible ? "" : "hidden";
  return `(() => {
    const el = document.getElementById(${JSON.stringify(CURSOR_OVERLAY_ID)});
    if (el) el.style.visibility = ${JSON.stringify(val)};
    return Boolean(el);
  })()`;
}

/**
 * Build a JS expression to completely remove the cursor overlay from the page.
 *
 * @returns {string}
 */
export function buildCursorRemoveExpression() {
  return `(() => {
    const st = window.__quickBuCursorState__;
    if (st?.pressTimer) clearTimeout(st.pressTimer);
    delete window.__quickBuCursorState__;
    const el = document.getElementById(${JSON.stringify(CURSOR_OVERLAY_ID)});
    if (el) {
      el.remove();
      return true;
    }
    return false;
  })()`;
}
