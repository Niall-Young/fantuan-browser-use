export const CURSOR_OVERLAY_ID = "__fantuan_ai_cursor__";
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
 * and animates a non-interactive virtual AI cursor arrow + click ripple inside a
 * Shadow DOM overlay on the target page.
 *
 * @param {{ x: number, y: number, action?: "click" | "hover", clickCount?: number }} opts
 * @returns {string}
 */
export function buildCursorActionExpression({
  x,
  y,
  action = "click",
  clickCount = 1,
}) {
  const safeX = Number.isFinite(Number(x)) ? Math.round(Number(x)) : 0;
  const safeY = Number.isFinite(Number(y)) ? Math.round(Number(y)) : 0;
  const safeAction = action === "hover" ? "hover" : "click";
  const safeClickCount = Math.max(1, Math.min(3, Number(clickCount) || 1));

  return `(() => {
    const HOST_ID = ${JSON.stringify(CURSOR_OVERLAY_ID)};
    const x = ${safeX};
    const y = ${safeY};
    const action = ${JSON.stringify(safeAction)};
    const clickCount = ${safeClickCount};

    const mountTarget = document.documentElement || document.body;
    if (!mountTarget) return false;

    let host = document.getElementById(HOST_ID);
    let state = window.__fantuanCursorState__;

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
              transform 180ms cubic-bezier(0.23, 1, 0.32, 1),
              opacity 180ms ease-out;
          }
          .cursor.visible {
            opacity: 1;
          }
          .cursor-inner {
            position: relative;
            transform-origin: 3px 3px;
            transition: transform 130ms cubic-bezier(0.23, 1, 0.32, 1);
            filter: drop-shadow(0 3px 8px rgba(15, 23, 42, 0.22)) drop-shadow(0 1px 2px rgba(15, 23, 42, 0.12));
          }
          .cursor.pressing .cursor-inner {
            transform: scale(0.86);
          }
          .arrow {
            display: block;
            width: 26px;
            height: 26px;
            overflow: visible;
          }
          .tag {
            position: absolute;
            left: 17px;
            top: 19px;
            padding: 2px 6.5px;
            border-radius: 999px;
            background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%);
            color: #ffffff;
            font: 600 10px/1.25 -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
            letter-spacing: 0.03em;
            box-shadow: 0 2px 8px rgba(37, 99, 235, 0.32), 0 0 0 1.5px rgba(255, 255, 255, 0.95);
            white-space: nowrap;
            user-select: none;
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
            animation: fantuan-ripple 420ms cubic-bezier(0.23, 1, 0.32, 1) forwards;
          }
          @keyframes fantuan-ripple {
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
            <svg class="arrow" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="fantuan-arrow-grad" x1="3" y1="2" x2="22" y2="23" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#3b82f6" />
                  <stop offset="100%" stop-color="#2563eb" />
                </linearGradient>
              </defs>
              <path
                d="M 3.6 4.4 C 3.1 2.7 4.7 1.8 6.3 2.6 L 21.8 10.4 C 23.6 11.3 23.4 13.6 21.4 14.0 Q 12.4 13.4 11.8 22.0 C 11.6 23.9 9.3 24.2 8.7 22.4 L 3.6 4.4 Z"
                fill="url(#fantuan-arrow-grad)"
                stroke="#ffffff"
                stroke-width="1.8"
                stroke-linejoin="round"
                stroke-linecap="round"
              />
            </svg>
            <span class="tag">AI</span>
          </div>
        </div>
      \`;

      mountTarget.appendChild(host);
      state = {
        visible: false,
        x,
        y,
        hideTimer: null,
        pressTimer: null,
      };
      window.__fantuanCursorState__ = state;
    }

    const shadow = host.shadowRoot;
    const cursorEl = shadow.querySelector(".cursor");
    if (!cursorEl) return false;

    if (!state) {
      state = { visible: false, x, y, hideTimer: null, pressTimer: null };
      window.__fantuanCursorState__ = state;
    }

    if (state.hideTimer) {
      clearTimeout(state.hideTimer);
      state.hideTimer = null;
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

    state.hideTimer = setTimeout(() => {
      cursorEl.classList.remove("visible");
      state.visible = false;
      state.hideTimer = null;
    }, 1800);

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
    const st = window.__fantuanCursorState__;
    if (st?.hideTimer) clearTimeout(st.hideTimer);
    if (st?.pressTimer) clearTimeout(st.pressTimer);
    delete window.__fantuanCursorState__;
    const el = document.getElementById(${JSON.stringify(CURSOR_OVERLAY_ID)});
    if (el) {
      el.remove();
      return true;
    }
    return false;
  })()`;
}
