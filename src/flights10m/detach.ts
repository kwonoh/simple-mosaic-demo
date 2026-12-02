import type { ClauseSource, MosaicClient } from "@uwdata/mosaic-core";
import * as vg from "@uwdata/vgplot";

/**
 * Undo what a view added when it mounted: disconnect its query clients, and
 * remove the selection clauses it published (brushes, presets), so other
 * views aren't left filtered by something no longer on screen.
 */
export const detach = (
  selection: vg.Selection,
  clients: MosaicClient[],
  sources: ClauseSource[] = [],
) => {
  clients.forEach((client) => vg.coordinator().disconnect(client));
  const clauses = selection.clauses.filter((c) => sources.includes(c.source));
  if (clauses.length) selection.reset(clauses);
};
