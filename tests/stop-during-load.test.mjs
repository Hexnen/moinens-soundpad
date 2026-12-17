// node --test tests/*.test.mjs
// Stop all (or a GM leaving) while a one-shot is still loading must keep that sound silent.
import { test } from "node:test";
import assert from "node:assert/strict";

let release;
let played = 0;
globalThis.window = { setTimeout: () => 1, clearTimeout: () => {} };
globalThis.document = { createElement: () => ({ canPlayType: () => "" }) };
globalThis.game = {
  user: { isGM: false },
  modules: { get: () => undefined },
  audio: {
    locked: false,
    environment: {},
    create: () => ({
      load: () => new Promise((resolve) => { release = resolve; }),
      play: () => { played++; return Promise.resolve(); },
      stop() {},
      addEventListener() {}
    })
  }
};
const { SoundPadEngine } = await import("../scripts/engine.mjs");

const layer = { id: "hit", url: "x.ogg" };
async function run(stop, opts) {
  const eng = new SoundPadEngine();
  played = 0;
  const p = eng.playOneShot("pad", layer, opts);
  stop(eng);
  release();
  return { result: await p, played };
}

test("Stop all during the load: the one-shot does not start", async () => {
  assert.deepEqual(await run((e) => e.stopManual()), { result: false, played: 0 });
});

test("the GM who sent it leaves during the load: not started", async () => {
  assert.equal((await run((e) => e.stopManual("gmA"), { owner: "gmA" })).played, 0);
  assert.equal((await run((e) => e.stopMirrored(), { owner: "gmA" })).played, 0);
});

test("another GM's stop leaves it alone", async () => {
  assert.equal((await run((e) => e.stopManual("gmB"), { owner: "gmA" })).played, 1);
  assert.equal((await run((e) => e.stopManual("gmB"))).played, 1);
  assert.equal((await run((e) => e.stopMirrored())).played, 1);
});
