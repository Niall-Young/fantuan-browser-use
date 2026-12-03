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

test("buildCursorActionExpression produces valid JS with rounded coords and click defaults", () => {
  const expr = buildCursorActionExpression({
    x: 123.6,
    y: 456.2,
    action: "click",
    clickCount: 2,
  });

  // Verify the generated snippet parses as valid JavaScript
  assert.doesNotThrow(() => new Function(`return (${expr});`));
  assert.match(expr, new RegExp(CURSOR_OVERLAY_ID));
  assert.match(expr, /const x = 124;/);
  assert.match(expr, /const y = 456;/);
  assert.match(expr, /const action = "click";/);
  assert.match(expr, /const clickCount = 2;/);
});

test("buildCursorActionExpression sanitizes invalid coords, action, and clickCount", () => {
  const expr = buildCursorActionExpression({
    x: Number.NaN,
    y: "bad",
    action: "hover",
    clickCount: 99,
  });

  assert.doesNotThrow(() => new Function(`return (${expr});`));
  assert.match(expr, /const x = 0;/);
  assert.match(expr, /const y = 0;/);
  assert.match(expr, /const action = "hover";/);
  assert.match(expr, /const clickCount = 3;/);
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
  assert.match(expr, /__fantuanCursorState__/);
});
