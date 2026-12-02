import * as vg from "@uwdata/vgplot";

export type Preset = {
  id: string;
  label: string;
  predicate: ReturnType<typeof vg.sql>;
  /** For a range on a charted field: applied by moving that chart's brush. */
  brush?: { field: string; range: [number, number] };
};

/**
 * Presets in one group replace each other; presets in different groups
 * combine with AND. Each group object doubles as its selection clause source.
 */
export type PresetGroup = { id: string; label: string; presets: Preset[] };

export type PresetTarget = { isActive: () => boolean; set: (on: boolean) => void };

/** The default target: one clause per group, so a new preset replaces the old one. */
export const clauseTarget = (
  selection: vg.Selection,
  group: PresetGroup,
  preset: Preset,
): PresetTarget => ({
  isActive: () =>
    selection.clauses.some((clause) => clause.source === group && clause.value === preset.id),
  set: (on) =>
    selection.update({
      source: group,
      clients: new Set(), // empty: the preset filters every view
      fields: [],
      value: on ? preset.id : null,
      predicate: on ? preset.predicate : null, // null removes the clause
    }),
});

export const PRESET_GROUPS: PresetGroup[] = [
  {
    id: "time",
    label: "Time of day",
    presets: [
      {
        id: "morning",
        label: "Morning (5-9h)",
        predicate: vg.sql`time >= 5 AND time < 9`,
        brush: { field: "time", range: [5, 9] },
      },
      {
        id: "evening",
        label: "Evening (17-24h)",
        predicate: vg.sql`time >= 17`,
        brush: { field: "time", range: [17, 24] },
      },
      {
        id: "redeye",
        label: "Red-eye (0-5h)",
        predicate: vg.sql`time < 5`,
        brush: { field: "time", range: [0, 5] },
      },
    ],
  },
  {
    id: "delay",
    label: "Delay",
    presets: [
      {
        id: "late60",
        label: "Late > 60 min",
        predicate: vg.sql`delay > 60`,
        brush: { field: "delay", range: [60, Infinity] },
      },
      {
        id: "dep30",
        label: "Departed > 30 min late",
        predicate: vg.sql`dep_delay > 30`,
      },
    ],
  },
  {
    id: "distance",
    label: "Distance",
    presets: [
      {
        id: "long",
        label: "Long-haul (≥ 2,000 mi)",
        predicate: vg.sql`distance >= 2000`,
        brush: { field: "distance", range: [2000, Infinity] },
      },
    ],
  },
  {
    id: "event",
    label: "Events",
    presets: [
      {
        id: "holiday",
        label: "Holiday rush (Dec 20-Jan 2)",
        // Both seasons in the data: Jan 1-2 2006 and Dec 20 2006-Jan 2 2007.
        predicate: vg.sql`(month(date) = 12 AND day(date) >= 20) OR (month(date) = 1 AND day(date) <= 2)`,
      },
      {
        id: "storm",
        label: "Feb 2007 storm (Feb 13-16)",
        predicate: vg.sql`date BETWEEN DATE '2007-02-13' AND DATE '2007-02-16'`,
      },
      {
        id: "security",
        label: "Aug 10 2006 security alert",
        predicate: vg.sql`date = DATE '2006-08-10'`,
      },
    ],
  },
];
