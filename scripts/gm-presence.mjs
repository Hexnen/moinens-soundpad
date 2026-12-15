/**
 * A GM user's presence changed (Foundry "userConnected", every client). Pure (node tests: tests/gm-presence.test.mjs).
 *
 * Mirrored one-shots and repeaters live only in each client's memory. When a GM goes offline (its LAST socket closed: Foundry
 * fires userConnected only when the user's active state changes), its repeaters are unreachable, so every other client drops the
 * copies it mirrored from that GM. A GM that comes back may be the SAME page after a brief socket drop: its repeaters never
 * stopped, but nobody mirrors them any more and nothing would ever send them again (its own reconnect only asks the others for
 * their state). So every other client asks again (the bus hello): each GM page answers with its own running repeaters
 * (bughunt 6, SP-2). A reloaded GM page answers nothing, which is right too.
 */
export function onGmPresence(user, connected, { stopManual, requestState }) {
  if (!user?.isGM || user.isSelf) return;
  if (connected) requestState();
  else stopManual(user.id);
}
