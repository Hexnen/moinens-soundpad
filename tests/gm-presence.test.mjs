// node --test tests/*.test.mjs
// SP-2: a GM whose socket dropped briefly comes back with its repeaters still running; the others must ask for them again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { onGmPresence } from "../scripts/gm-presence.mjs";

const spy = () => { const calls = []; return { calls, stopManual: (id) => calls.push(["stop", id]), requestState: () => calls.push(["ask"]) }; };

test("a GM going offline: its mirrored sounds stop", () => {
  const s = spy();
  onGmPresence({ id: "gm1", isGM: true, isSelf: false }, false, s);
  assert.deepEqual(s.calls, [["stop", "gm1"]]);
});

test("a GM coming back: the running repeaters are asked for again", () => {
  const s = spy();
  onGmPresence({ id: "gm1", isGM: true, isSelf: false }, true, s);
  assert.deepEqual(s.calls, [["ask"]]);
});

test("players and this user itself: nothing", () => {
  const s = spy();
  onGmPresence({ id: "p1", isGM: false, isSelf: false }, false, s);
  onGmPresence({ id: "p1", isGM: false, isSelf: false }, true, s);
  onGmPresence({ id: "me", isGM: true, isSelf: true }, false, s);
  onGmPresence({ id: "me", isGM: true, isSelf: true }, true, s);
  onGmPresence(null, true, s);
  assert.deepEqual(s.calls, []);
});
