// node --test tests/*.test.mjs
// Deleting the live mix playlist re-renders the open window (its sounds go with it and fire no hooks of their own).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../scripts/module.mjs", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("deletePlaylist of the managed mix re-renders, another playlist does not", () => {
  const start = src.indexOf("  const rerender = (doc)");
  const end = src.indexOf("  // Mirrored repeaters live only");
  assert.ok(start > 0 && end > start);
  const hooks = {};
  let renders = 0;
  new Function("life", "ownFlag", "rerenderApps", "cleanupStopped", src.slice(start, end))(
    { on: (name, fn) => { hooks[name] = fn; } }, (doc, key) => doc?.flags?.[key], () => renders++, () => {});
  hooks.deletePlaylist?.({ flags: {} });
  assert.equal(renders, 0);
  hooks.deletePlaylist?.({ flags: { managed: true } });
  assert.equal(renders, 1);
});
