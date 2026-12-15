// node --test tests/*.test.mjs
// Moinen's Sound Filters' rack (attachGlobal) lives from attach to the Sound's "stop"/"end" (moinens-sound-filters module.mjs).
// So it must be attached right before EVERY play: a bed stopped after IDLE_STOP_MS and raised again replays the same Sound, and a
// Sound that is loaded but never played (preload, a shot dropped after loading, a ui cue's spare) must not carry one (it would sit in
// the filters' LOOSE_RACKS for good). Bughunt 6, SP-1.
import { test } from "node:test";
import assert from "node:assert/strict";

class FakeSound {
  constructor(o) { Object.assign(this, o); this.playing = false; this.failed = false; this.duration = 16; this.gain = { value: 0 }; this.effects = []; this.plays = []; this.l = {}; }
  async load() {}
  async play(opts) { this.playing = true; this.plays.push({ opts, racked: this.effects.some((e) => e.rack) }); }
  fade() {}
  stop() { if ( !this.playing ) return; this.playing = false; this.#emit("stop"); }
  dispatchEvent(e) { this.#emit(e.type); return true; }
  #emit(k) { const fs = this.l[k] ?? []; this.l[k] = []; fs.forEach((f) => f()); }
  schedule() {}
  addEventListener(k, f) { (this.l[k] ??= []).push(f); }
}
const made = [];
const LOOSE = new Set();
// The real attachGlobal's lifetime, faithfully: idempotent while attached, removed on stop/end.
const attachGlobal = (sound) => {
  const existing = sound.effects.find((e) => e.rack);
  if ( existing ) return existing;
  const rack = { rack: true };
  sound.effects.push(rack); LOOSE.add(rack);
  const done = () => { LOOSE.delete(rack); const i = sound.effects.indexOf(rack); if ( i >= 0 ) sound.effects.splice(i, 1); };
  sound.addEventListener("stop", done); sound.addEventListener("end", done);
  return rack;
};
globalThis.game = {
  audio: { locked: false, environment: "ENV", music: "MUS", create: (o) => { const s = new FakeSound(o); made.push(s); return s; }, buffers: { getBuffer: () => null } },
  modules: new Map([["moinens-sound-filters", { active: true, api: { attachGlobal } }]])
};
const realNow = performance.now.bind(performance);
let skew = 0;
performance.now = () => realNow() + skew;
const { createLocalApi, makeSound, attachFilters, releaseFilters } = await import("../scripts/local-mix.mjs");
const api = createLocalApi({ getPad: async () => null, localSrc: () => null });
const tick = () => new Promise((r) => setTimeout(r, 5));

test("a bed stopped while idle and raised again is filtered again", async () => {
  const m = api.mix("rack-bed", {});
  const b = m.bed("rain", "rain.ogg");
  b.to(0.5); await tick();
  const s = b.sound;
  assert.equal(s.plays[0].racked, true, "first play racked");
  b.to(0); skew += 5000; b.to(0);           // > IDLE_STOP_MS at 0: stopped
  assert.equal(s.playing, false);
  b.to(0.5); await tick();
  assert.equal(s.plays.length, 2);
  assert.equal(s.plays[1].racked, true, "the replay of the same Sound carries the rack too");
  m.close(0);
});

test("loaded but never played: no rack left behind", async () => {
  LOOSE.clear();
  const m = api.mix("rack-preload", {});
  await m.preload(["p1.ogg", "p2.ogg"]);
  assert.equal(LOOSE.size, 0, "preload attaches nothing");
  assert.equal(await m.shot("gone.ogg", { delay: -20000 }), false);
  assert.equal(LOOSE.size, 0, "a shot dropped after loading attaches nothing");
  m.close(0);
});

test("a ui cue's ready Sound: racked ahead, released when dropped unplayed", async () => {
  LOOSE.clear();
  const s = await makeSound("cue.ogg", "IFACE");
  attachFilters(s); attachFilters(s);
  assert.equal(LOOSE.size, 1, "one rack, attached ahead");
  releaseFilters(s);
  assert.equal(LOOSE.size, 0, "released");
  assert.equal(s.effects.length, 0);
});
