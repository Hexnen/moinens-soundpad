/**
 * The module's names, in one place (no Foundry globals at import: node tests import it).
 *
 * This module was "Tabletop Audio SoundPads" (id `tabletop-audio-soundpads`) until 1.0.0; it is now "Moinen's SoundPad"
 * (id `moinens-soundpad`). What the old id left in a world:
 *   - settings `tabletop-audio-soundpads.*`  copied once to `moinens-soundpad.*` (migration.mjs; the old ones stay)
 *   - flags `flags.tabletop-audio-soundpads` on PlaylistSounds / AmbientSounds / the live-mix playlist: NOT rewritten.
 *     Every read goes through ownFlag/ownFlags (the new scope first, the old one as fallback); every write uses the new
 *     scope. Foundry's getFlag THROWS for the scope of a module that is not active, so the old scope is read from
 *     `doc.flags` directly, never with getFlag.
 * Both installed and active at once: the old module runs, this one stays passive (legacyActive; module.mjs warns the GM).
 */

export const MODULE_ID = "moinens-soundpad";
export const LEGACY_ID = "tabletop-audio-soundpads";

/** Is the old module active in this world (then this one stays passive: one mix, one socket, one click listener). */
export function legacyActive() {
  return !!globalThis.game?.modules?.get?.(LEGACY_ID)?.active;
}

/** This module's flags of a document: the old scope's, overlaid by the new scope's (a plain object, {} when none). */
export function ownFlags(doc) {
  const f = doc?.flags;
  const old = f?.[LEGACY_ID], cur = f?.[MODULE_ID];
  if (!old) return cur ?? {};
  if (!cur) return old;
  return { ...old, ...cur };
}

/** One flag of this module on a document (new scope first, the old scope as fallback); undefined when unset. */
export function ownFlag(doc, key) {
  const f = doc?.flags;
  const v = f?.[MODULE_ID]?.[key];
  return v !== undefined ? v : f?.[LEGACY_ID]?.[key];
}
