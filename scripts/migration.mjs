/**
 * One-time copy of the settings the module stored under its old id (`tabletop-audio-soundpads.*`, ids.mjs) to its new id
 * (`moinens-soundpad.*`). Copy only: the old settings are never deleted or changed, so the old module still works if it is
 * switched back on. A setting the new id already holds is never overwritten.
 *
 *   client (this browser's localStorage)  every client, on "setup" (after every "init" registered its settings, before any read)
 *   world                                 the active GM, on "ready" (Foundry refuses world writes earlier)
 *   user (none today; generic)            every client for its own user, on "ready"
 * Done once: `migrationVersion` (world) / `clientMigrationVersion` (client) hold MIGRATION_VERSION afterwards. Only the
 * settings this module REGISTERS are looked at (whatever the old id stored under other keys stays where it is).
 * Flags are not migrated here: ids.mjs reads the old flag scope as a fallback (see there why).
 *
 * The planner is pure (node tests); the Foundry glue only touches globals inside functions.
 */

import { MODULE_ID, LEGACY_ID } from "./ids.mjs";

export const MIGRATION_VERSION = 1;
const WORLD_MARK = "migrationVersion";
const CLIENT_MARK = "clientMigrationVersion";
const MARKS = new Set([WORLD_MARK, CLIENT_MARK]);

/**
 * Which settings to copy. `keys`: the registered keys of one scope (without namespace). `hasNew(key)`: the new id holds a
 * stored value. `oldValue(key)`: the old id's stored value, or undefined when none. Returns [{ key, value }].
 */
export function planCopies(keys, { hasNew, oldValue }) {
  const out = [];
  for (const key of keys) {
    if (MARKS.has(key) || hasNew(key)) continue;
    const value = oldValue(key);
    if (value !== undefined) out.push({ key, value });
  }
  return out;
}

/** The registered keys of this module in one scope ("world" | "client" | "user"). */
function registeredKeys(scope) {
  const keys = [];
  for (const s of game.settings.settings.values()) {
    if (s.namespace === MODULE_ID && s.scope === scope) keys.push(s.key);
  }
  return keys;
}

/** A stored Setting document's value as plain data (its source is a JSON string). */
function storedValue(doc) {
  if (!doc) return undefined;
  const raw = doc._source?.value;
  if (typeof raw === "string") {
    try { return JSON.parse(raw); } catch { /* not JSON: fall through */ }
  }
  return doc.value ?? undefined;
}

/** Register the two marks (call in "init"). */
export function registerMigrationSettings() {
  const { NumberField } = foundry.data.fields;
  const mark = () => new NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 0 });
  game.settings.register(MODULE_ID, WORLD_MARK, { scope: "world", config: false, type: mark() });
  game.settings.register(MODULE_ID, CLIENT_MARK, { scope: "client", config: false, type: mark() });
}

/** Client settings of the old id -> the new id, raw (localStorage holds the JSON text). Returns the copied keys. */
export function migrateLegacyClientSettings() {
  if ((game.settings.get(MODULE_ID, CLIENT_MARK) ?? 0) >= MIGRATION_VERSION) return [];
  const store = game.settings.storage.get("client");
  const plan = planCopies(registeredKeys("client"), {
    hasNew: (key) => store.getItem(`${MODULE_ID}.${key}`) !== null,
    oldValue: (key) => store.getItem(`${LEGACY_ID}.${key}`) ?? undefined
  });
  for (const { key, value } of plan) store.setItem(`${MODULE_ID}.${key}`, value);
  game.settings.set(MODULE_ID, CLIENT_MARK, MIGRATION_VERSION);
  if (plan.length) console.log(`${MODULE_ID} | copied ${plan.length} client setting(s) from ${LEGACY_ID}: ${plan.map((p) => p.key).join(", ")}`);
  return plan.map((p) => p.key);
}

/** World (active GM) and user settings of the old id -> the new id. Returns the copied keys. */
export async function migrateLegacySettings() {
  const world = game.settings.storage.get("world");
  const copied = [];
  let failed = 0;
  const copy = async (scope, user) => {
    const plan = planCopies(registeredKeys(scope), {
      hasNew: (key) => !!world.getSetting(`${MODULE_ID}.${key}`, user),
      oldValue: (key) => storedValue(world.getSetting(`${LEGACY_ID}.${key}`, user))
    });
    for (const { key, value } of plan) {
      try {
        await game.settings.set(MODULE_ID, key, value);
        copied.push(key);
      } catch (err) {
        failed++;
        console.warn(`${MODULE_ID} | could not copy ${LEGACY_ID}.${key}`, err);
      }
    }
  };
  // user scope: each client copies its own user's settings (no mark needed: a copy happens only while the new one is unset)
  await copy("user", game.userId);
  // world scope: one GM, once
  if (game.users.activeGM?.isSelf && (game.settings.get(MODULE_ID, WORLD_MARK) ?? 0) < MIGRATION_VERSION) {
    await copy("world", null);
    if (!failed) await game.settings.set(MODULE_ID, WORLD_MARK, MIGRATION_VERSION); // else: again on the next load
    if (copied.length) {
      console.log(`${MODULE_ID} | copied ${copied.length} setting(s) from ${LEGACY_ID}: ${copied.join(", ")}`);
      ui.notifications.info(game.i18n.format("TAS.Legacy.Migrated", { count: copied.length }));
    }
  }
  return copied;
}
