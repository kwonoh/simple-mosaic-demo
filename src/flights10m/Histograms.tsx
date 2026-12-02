import { useState } from "react";
import type { ClauseSource, MosaicClient } from "@uwdata/mosaic-core";
import * as vg from "@uwdata/vgplot";
import { registerBrushes, type Brushes } from "./brushes";
import { detach } from "./detach";
import { useMosaicView } from "./useMosaicView";

type Props = { table: string; selection: vg.Selection; brushes?: Brushes };

/**
 * vgplot returns a DOM element; mosaic-plot sets its `value` to the Plot
 * instance (the Observable "viewof" convention). Its marks are the query
 * clients and its interactors (brushes) are the selection clause sources.
 */
type PlotElement = HTMLElement & {
  value: { marks: MosaicClient[]; interactors: ClauseSource[] };
};

const CHARTS = [
  ["delay", "Arrival Delay (min)"],
  ["time", "Departure Time (hour)"],
  ["distance", "Flight Distance (miles)"],
] as const;

// Hide by filtering to no rows rather than rebuilding the charts, which would
// drop the brushes.
const setUnfilteredShown = (hide: vg.Selection, source: object, shown: boolean) => {
  if (shown) hide.reset();
  else hide.update({ source, fields: [], value: true, predicate: vg.literal(false) });
};

const histogram = (
  table: string,
  selection: vg.Selection,
  hideUnfiltered: vg.Selection,
  field: string,
  label: string,
) =>
  vg.plot(
    vg.rectY(vg.from(table, { filterBy: hideUnfiltered }), {
      x: vg.bin(field),
      y: vg.count(),
      fill: "dimgrey",
      insetLeft: 0.5,
      insetRight: 0.5,
    }),
    vg.rectY(vg.from(table, { filterBy: selection }), {
      x: vg.bin(field),
      y: vg.count(),
      fill: "steelblue",
      insetLeft: 0.5,
      insetRight: 0.5,
    }),
    vg.intervalX({ as: selection }),
    vg.xDomain(vg.Fixed),
    vg.xLabel(label),
    vg.yTickFormat("s"),
    vg.width(600),
    vg.height(200),
  ) as PlotElement;

export const Histograms = ({ table, selection, brushes }: Props) => {
  const [showUnfiltered, setShowUnfiltered] = useState(true);
  const [hideUnfiltered] = useState(() => vg.Selection.single());
  const [hideSource] = useState(() => ({}));

  const mount = useMosaicView(() => {
    const plots = CHARTS.map(([field, label]) =>
      histogram(table, selection, hideUnfiltered, field, label),
    );
    const unregister = registerBrushes(
      brushes,
      CHARTS.map(([field], i) => [field, plots[i].value.interactors[0]]),
    );
    return {
      element: vg.vconcat(...plots),
      dispose: () => {
        unregister();
        detach(
          selection,
          plots.flatMap((plot) => plot.value.marks),
          plots.flatMap((plot) => plot.value.interactors),
        );
      },
    };
  }, [table, selection, hideUnfiltered, brushes]);

  return (
    <div>
      <div ref={mount} />
      <label className="show-unfiltered">
        <input
          type="checkbox"
          checked={showUnfiltered}
          onChange={(e) => {
            setShowUnfiltered(e.target.checked);
            setUnfilteredShown(hideUnfiltered, hideSource, e.target.checked);
          }}
        />
        Show unfiltered
      </label>
    </div>
  );
};
