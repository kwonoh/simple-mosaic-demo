// Presets shown as chart brushes. Everything that touches mosaic-plot's brush
// internals lives here; without `brushes`, presets fall back to plain clauses.
import type { ClauseSource } from "@uwdata/mosaic-core";
import type { Preset, PresetTarget } from "./presets";

/**
 * A chart's intervalX brush (mosaic-plot's Interval1D interactor; not a public
 * API). `scale` is set once the chart renders; `publish` takes a pixel extent,
 * moves the brush rectangle and updates the selection.
 */
type Brush = {
  scale?: Scale;
  value?: number[];
  publish: (pixels: number[] | null) => void;
};
type Scale = { domain: number[]; apply: (v: number) => number };

export type Brushes = Map<string, Brush>;

export const registerBrushes = (
  brushes: Brushes | undefined,
  byField: [field: string, interactor: ClauseSource][],
) => {
  byField.forEach(([field, interactor]) => brushes?.set(field, interactor as Brush));
  return () => byField.forEach(([field]) => brushes?.delete(field));
};

// Clamped so open-ended ranges (e.g. [2000, Infinity]) stay on the axis.
const toPixels = (scale: Scale, range: number[]) => {
  const [lo, hi] = [Math.min(...scale.domain), Math.max(...scale.domain)];
  return range.map((v) => scale.apply(Math.min(Math.max(v, lo), hi)));
};

/**
 * Undefined if the preset has no brush or the chart hasn't rendered yet, so
 * the caller can fall back to a clause.
 */
export const brushTarget = (
  brushes: Brushes | undefined,
  preset: Preset,
): PresetTarget | undefined => {
  const brush = preset.brush && brushes?.get(preset.brush.field);
  const scale = brush?.scale;
  if (!brush || !scale) return undefined;
  const pixels = toPixels(scale, preset.brush!.range);
  return {
    // The brush snaps to pixels, so compare to within a pixel.
    isActive: () =>
      !!brush.value && toPixels(scale, brush.value).every((p, i) => Math.abs(p - pixels[i]) < 1),
    set: (on) => brush.publish(on ? pixels : null),
  };
};
