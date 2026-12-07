// node --test tests/rename.test.mjs
// The 1.0.0 rename (tabletop-audio-soundpads -> moinens-soundpad): old-scope flags read as fallback (ids.mjs),
// the one-time settings copy plan (migration.mjs), the old module detected as active, nothing of the old id left behind.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { MODULE_ID, LEGACY_ID, ownFlag, ownFlags, legacyActive } from "../scripts/ids.mjs";
import { planCopies } from "../scripts/migration.mjs";

globalThis.document ??= { createElement: () => ({ canPlayType: () => "" }) };
const { spritesOf } = await import("../scripts/sprite-playback.mjs");

test("ids", () => {
  assert.equal(MODULE_ID, "moinens-soundpad");
  assert.equal(LEGACY_ID, "tabletop-audio-soundpads");
  assert.equal(JSON.parse(readFileSync(new URL("../module.json", import.meta.url))).id, MODULE_ID);
});

test("flags: the new scope first, the old scope as fallback, merged", () => {
  const old = { flags: { [LEGACY_ID]: { key: "a::1", managed: true, type: "music" } } };
  const both = { flags: { [LEGACY_ID]: { key: "old", type: "music" }, [MODULE_ID]: { key: "new" } } };
  assert.equal(ownFlag(old, "managed"), true);
  assert.equal(ownFlag(old, "key"), "a::1");
  assert.equal(ownFlag(both, "key"), "new");
  assert.equal(ownFlag(both, "type"), "music");
  assert.deepEqual(ownFlags(both), { key: "new", type: "music" });
  assert.deepEqual(ownFlags({}), {});
  assert.equal(ownFlag(null, "key"), undefined);
  assert.equal(ownFlag({ flags: { [MODULE_ID]: { managed: false }, [LEGACY_ID]: { managed: true } } }, "managed"), false);
});

test("a multi-hit sound dragged by the old module still plays hits (old-scope sprites, new-scope seed)", () => {
  const sprites = [{ offset: 0, duration: 1 }, { offset: 1.2, duration: 0.8 }];
  const doc = { path: "tabletop-audio/x.ogg", flags: { [LEGACY_ID]: { sprites, spritePath: "tabletop-audio/x.ogg" }, [MODULE_ID]: { spriteSeed: 7 } } };
  assert.deepEqual(spritesOf(doc), sprites);
  assert.equal(ownFlag(doc, "spriteSeed"), 7);
  assert.equal(spritesOf({ path: "y.ogg", flags: { [LEGACY_ID]: { sprites, spritePath: "x.ogg" } } }), null);
});

test("legacyActive reads game.modules", () => {
  const prev = globalThis.game;
  globalThis.game = { modules: new Map([[LEGACY_ID, { active: true }]]) };
  assert.equal(legacyActive(), true);
  globalThis.game = { modules: new Map([[LEGACY_ID, { active: false }]]) };
  assert.equal(legacyActive(), false);
  globalThis.game = { modules: new Map() };
  assert.equal(legacyActive(), false);
  globalThis.game = prev;
});

test("planCopies: only what the new id lacks and the old id has; never the marks", () => {
  const stored = new Map([["broadcast", false], ["audioSource", "cdn"], ["integrations", { localApi: false }], ["migrationVersion", 3]]);
  const plan = planCopies(["broadcast", "audioSource", "integrations", "lastPad", "migrationVersion", "clientMigrationVersion"], {
    hasNew: (k) => k === "audioSource",
    oldValue: (k) => (stored.has(k) ? stored.get(k) : undefined)
  });
  assert.deepEqual(plan, [{ key: "broadcast", value: false }, { key: "integrations", value: { localApi: false } }]);
});

test("no old id left in the code except where it is meant to be", () => {
  const allowed = new Set(["ids.mjs", "migration.mjs", "paths.mjs", "module.mjs", "local-mix.mjs", "ui-sounds.mjs", "sprite-playback.mjs"]);
  const dir = new URL("../scripts/", import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".mjs"))) {
    const src = readFileSync(new URL(f, dir), "utf8");
    if (!allowed.has(f)) assert.ok(!src.includes(LEGACY_ID), `${f} names the old id`);
    // the only code (not comment) use outside ids.mjs: the historical audio-cache path prefix
    const code = src.split("\n").filter((l) => !/^\s*(\*|\/\/|\/\*)/.test(l) && l.includes(`"${LEGACY_ID}"`));
    if (f !== "ids.mjs") assert.deepEqual(code, [], `${f}: ${code.join(" | ")}`);
  }
  for (const f of ["styles/soundpads.css", "templates/soundpad.hbs", "templates/help.hbs", "templates/gear.hbs"]) {
    assert.ok(!readFileSync(new URL(`../${f}`, import.meta.url), "utf8").includes(LEGACY_ID), f);
  }
});
