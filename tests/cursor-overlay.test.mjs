import test from "node:test";
import assert from "node:assert/strict";
import {
  CURSOR_OVERLAY_ID,
  DEFAULT_SHOW_CURSOR,
  buildCursorActionExpression,
  buildCursorRemoveExpression,
  buildCursorVisibilityExpression,
  normalizeShowCursor,
} from "../extension/cursor-overlay.js";

test("normalizeShowCursor defaults to true for non-boolean values", () => {
  assert.equal(DEFAULT_SHOW_CURSOR, true);
  assert.equal(normalizeShowCursor(undefined), true);
  assert.equal(normalizeShowCursor(null), true);
  assert.equal(normalizeShowCursor("false"), true);
  assert.equal(normalizeShowCursor(0), true);
  assert.equal(normalizeShowCursor(true), true);
  assert.equal(normalizeShowCursor(false), false);
});

test("buildCursorActionExpression produces valid persistent arrow JS without AI badge", () => {
  const expr = buildCursorActionExpression({
    x: 123.6,
    y: 456.2,
    action: "click",
    clickCount: 2,
  });

  // Verify the generated snippet parses as valid JavaScript
  assert.doesNotThrow(() => new Function(`return (${expr});`));
  assert.match(expr, new RegExp(CURSOR_OVERLAY_ID));
  assert.match(expr, /const rawX = 124;/);
  assert.match(expr, /const rawY = 456;/);
  assert.match(expr, /const action = "click";/);
  assert.match(expr, /const clickCount = 2;/);
  assert.doesNotMatch(expr, /class="tag"/);
  assert.doesNotMatch(expr, /hideTimer/);
});

test("buildCursorActionExpression supports idle presence and sanitizes invalid coords", () => {
  const idleExpr = buildCursorActionExpression({ action: "idle" });
  assert.doesNotThrow(() => new Function(`return (${idleExpr});`));
  assert.match(idleExpr, /const rawX = null;/);
  assert.match(idleExpr, /const rawY = null;/);
  assert.match(idleExpr, /const action = "idle";/);

  const badExpr = buildCursorActionExpression({
    x: Number.NaN,
    y: "bad",
    action: "hover",
    clickCount: 99,
  });

  assert.doesNotThrow(() => new Function(`return (${badExpr});`));
  assert.match(badExpr, /const rawX = null;/);
  assert.match(badExpr, /const rawY = null;/);
  assert.match(badExpr, /const action = "hover";/);
  assert.match(badExpr, /const clickCount = 3;/);
});

test("buildCursorVisibilityExpression toggles visibility for clean screenshots", () => {
  const hideExpr = buildCursorVisibilityExpression(false);
  const showExpr = buildCursorVisibilityExpression(true);

  assert.doesNotThrow(() => new Function(`return (${hideExpr});`));
  assert.doesNotThrow(() => new Function(`return (${showExpr});`));
  assert.match(hideExpr, /"hidden"/);
  assert.match(showExpr, /""/);
});

test("buildCursorRemoveExpression parses cleanly and targets overlay host id", () => {
  const expr = buildCursorRemoveExpression();

  assert.doesNotThrow(() => new Function(`return (${expr});`));
  assert.match(expr, new RegExp(CURSOR_OVERLAY_ID));
  assert.match(expr, /__quickBuCursorState__/);
});
