// node --test tests/*.test.mjs
// SP-3: the per-cue volumes are a CLIENT setting (localStorage) shared by every tab of this browser, but its onChange runs only in the
// tab that wrote it (sync-primitives P11). A tab that cached the object must not write its stale copy over a sibling tab's change,
// and must hear the new volume once the sibling saved it (the browser's "storage" event).
import { test } from "node:test";
import assert from "node:assert/strict";

const store = new Map();             // the browser's localStorage, shared by "tabs"
const KEY = "moinens-soundpad.uiVolumes";
const winListeners = new Map();
globalThis.window = { addEventListener: (k, f) => (winListeners.get(k) ?? winListeners.set(k, []).get(k)).push(f) };
globalThis.Hooks = { once: () => {}, on: () => {}, callAll: () => {} };
globalThis.game = {
  ready: true,
  audio: { locked: true, unlock: new Promise(() => {}) },
  settings: {
    get: (m, k) => JSON.parse(store.get(`${m}.${k}`) ?? "{}"),
    set: async (m, k, v) => { store.set(`${m}.${k}`, JSON.stringify(v)); return v; }   // no onChange: as in a sibling tab
  },
  modules: { get: () => undefined }
};
const U = await import("../scripts/ui-sounds.mjs");

test("a sibling tab's saved volume is neither lost nor ignored", async () => {
  assert.equal(U.cueVolume("sys.hit"), 1);                       // this tab reads (and caches) the stored object
  store.set(KEY, JSON.stringify({ "sys.hit": 0.5 }));            // the sibling tab saves a volume
  for (const f of winListeners.get("storage") ?? []) f({ key: KEY });
  assert.equal(U.cueVolume("sys.hit"), 0.5, "this tab plays the new volume");
  await U.setCueVolume("sys.tab", 1.5);                          // this tab saves another cue
  assert.deepEqual(JSON.parse(store.get(KEY)), { "sys.hit": 0.5, "sys.tab": 1.5 }, "the sibling's change survives");
});

test("even without the storage event, a save starts from the stored object", async () => {
  store.set(KEY, JSON.stringify({ "sys.hit": 0.5, "sys.tab": 1.5, "sys.drop": 0.2 }));   // changed elsewhere, no event
  await U.setCueVolume("sys.tab", 1);
  assert.deepEqual(JSON.parse(store.get(KEY)), { "sys.hit": 0.5, "sys.drop": 0.2 });
});
