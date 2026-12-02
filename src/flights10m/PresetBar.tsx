import { useCallback, useEffect, useSyncExternalStore } from "react";
import * as vg from "@uwdata/vgplot";
import { brushTarget, type Brushes } from "./brushes";
import { detach } from "./detach";
import { clauseTarget, PRESET_GROUPS, type Preset, type PresetGroup } from "./presets";

type Props = { selection: vg.Selection; brushes?: Brushes };

// Which preset is active is read from the selection itself, so the buttons
// stay in sync however the selection changes (e.g. a reset elsewhere).
export const PresetBar = ({ selection, brushes }: Props) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      selection.addEventListener("value", onChange);
      return () => selection.removeEventListener("value", onChange);
    },
    [selection],
  );
  useSyncExternalStore(subscribe, () => selection.clauses); // re-render on change

  useEffect(() => () => detach(selection, [], PRESET_GROUPS), [selection]);

  const target = (group: PresetGroup, preset: Preset) =>
    brushTarget(brushes, preset) ?? clauseTarget(selection, group, preset);

  // Presets in a group replace each other, whatever their target.
  const toggle = (group: PresetGroup, preset: Preset) => {
    const wasActive = target(group, preset).isActive();
    group.presets
      .map((p) => target(group, p))
      .filter((t) => t.isActive())
      .forEach((t) => t.set(false));
    if (!wasActive) target(group, preset).set(true);
  };

  return (
    <div className="preset-bar">
      {PRESET_GROUPS.map((group) => (
        <div key={group.id} className="preset-group">
          <span className="preset-group-label">{group.label}</span>
          {group.presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="button"
              aria-pressed={target(group, preset).isActive()}
              onClick={() => toggle(group, preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      ))}
      {/* reset() also clears the brush rectangles on the charts. */}
      <button type="button" className="button preset-clear" onClick={() => selection.reset()}>
        Clear all filters
      </button>
    </div>
  );
};
