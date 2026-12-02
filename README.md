# simple-mosaic-demo

A React port of Mosaic's [Cross-Filter Flights (10M)](https://idl.uw.edu/mosaic/examples/flights-10m.html) example. Three linked histograms, a flight count, preset filters and a data table all filter each other over 10 million flights, queried live in DuckDB.

It shows how to use Mosaic (via vgplot) from React:

- **vgplot** charts and the **mosaic-inputs** table, mounted into React components
- a custom client built with **`makeClient`** from `@uwdata/mosaic-core` (see the [web clients guide](https://idl.uw.edu/mosaic/web-clients/))
- one crossfilter **Selection** shared by every view, including filter clauses set from React buttons
- switching between an in-browser **DuckDB-WASM** database and a **REST** DuckDB server

## Purpose

This is a **demo / proof of concept** of how we would use vgplot in a React app. It is meant to be read and presented, so the code is kept deliberately clean and simple:

- Small files, one concern each, in reading order (see [Code tour](#code-tour)).
- Plain React (`useState`, `useEffect`, `useSyncExternalStore`, refs) and the Mosaic APIs directly: no state library, no wrapper framework, no UI kit.
- Only the error handling a demo needs: a failed load shows a message and a Retry button.
- Hard-coded values (table name, server URL, chart sizes) where configuration would only add noise.

It is not production code. A real app would likely add tests, configuration for the data source and server, accessibility and responsive-layout work, and a decision on how Mosaic state (the coordinator, selections) is shared across pages.

For a real app, I prefer to add custom components for rendering charts because vgplot builds its own DOM outside React, which needs mounting glue, relies on internals for cleanup, and is hard to style. Moving a chart's brush from a preset button is another example: it depends on mosaic-plot internals ([`brushes.ts`](src/flights10m/brushes.ts)), while a custom component could take the brush range as a prop. With `makeClient`, Mosaic still handles the queries and cross-filtering while React renders the result, as [`Count.tsx`](src/flights10m/Count.tsx) does.

## Run it

```sh
pnpm install
pnpm dev
```

This project uses [pnpm](https://pnpm.io) (version pinned in `package.json`'s `packageManager`; `corepack enable` picks it up).

Open the URL Vite prints. On first load the browser downloads the flights parquet file (about 75 MB) into DuckDB-WASM, which takes a few seconds.

### Optional: REST backend

Choose **REST (localhost:3000)** in the Backend dropdown to run queries on a DuckDB server instead of in the browser. Start Mosaic's server first:

```sh
uvx duckdb-server
```

It listens on port 3000. The first time you switch to it, the server downloads the parquet file and builds the table itself. If the server isn't running, the page shows an error; start the server and click **Retry**.

## The data

10M US domestic flights from January 2006 to June 2007 ([parquet file](https://pub-1da360b43ceb401c809f68ca37c7f8a4.r2.dev/data/flights-10m.parquet)). The app loads these columns into a `flights10m` table:

| Column      | Meaning                                           |
| ----------- | ------------------------------------------------- |
| `delay`     | Arrival delay in minutes, clamped to -60...180    |
| `dep_delay` | Departure delay in minutes                        |
| `time`      | Departure time in fractional hours (13.5 = 13:30) |
| `distance`  | Flight distance in miles                          |
| `date`      | Flight date                                       |

June 2007 is partial (about 6K flights, against about 600K in other months).

## What's on the page

- **Backend**: DuckDB-WASM or REST.
- **Preset filters**: time of day, delay, distance and notable dates (holiday rush, the February 2007 storm, the August 10 2006 security alert). Presets for a range on a charted field (time of day, late arrivals, long-haul) move that chart's brush, so you see the range on the chart. Presets in one row replace each other; presets in different rows combine. **Clear all filters** also clears the chart brushes.
- **Flight count**: flights matching the current filters, out of the total.
- **Histograms**: arrival delay, departure time and distance. Drag on a chart to brush it; the other views update.
- **Raw data table**: matching rows, loaded as you scroll. Click a header to sort.

## Code tour

Everything lives in [`src/flights10m/`](src/flights10m/). A suggested reading order:

| File                                                    | What it does                                                                                                                  |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [`index.tsx`](src/flights10m/index.tsx)                 | The page: backend dropdown, loading / error state, dashboard                                                                  |
| [`data.ts`](src/flights10m/data.ts)                     | Table name and the SQL that loads it                                                                                          |
| [`backends.ts`](src/flights10m/backends.ts)             | WASM and REST connectors; `useBackend` hook that holds the selected backend, loads the table, and offers `switchTo` / `retry` |
| [`Dashboard.tsx`](src/flights10m/Dashboard.tsx)         | Creates the crossfilter selection and passes it to every view                                                                 |
| [`Count.tsx`](src/flights10m/Count.tsx)                 | Custom client built with `makeClient`                                                                                         |
| [`Histograms.tsx`](src/flights10m/Histograms.tsx)       | vgplot histograms with interval brushes                                                                                       |
| [`Table.tsx`](src/flights10m/Table.tsx)                 | mosaic-inputs `Table`                                                                                                         |
| [`presets.ts`](src/flights10m/presets.ts)               | Preset definitions (label + SQL predicate) and the default clause target                                                      |
| [`PresetBar.tsx`](src/flights10m/PresetBar.tsx)         | Preset buttons; applies each preset through a brush target if it has one, otherwise a clause target                           |
| [`brushes.ts`](src/flights10m/brushes.ts)               | Optional add-on: applies range presets by moving a chart's brush (all mosaic-plot brush internals live here)                  |
| [`useMosaicView.ts`](src/flights10m/useMosaicView.ts)   | Hook that mounts a vgplot / mosaic-inputs view into a div (callback ref) and disposes of it on unmount                        |
| [`detach.ts`](src/flights10m/detach.ts)                 | Cleanup helper: disconnects a view's clients and removes the selection clauses it added                                       |
| [`BackendSelect.tsx`](src/flights10m/BackendSelect.tsx) | Backend dropdown                                                                                                              |
| [`index.css`](src/flights10m/index.css)                 | Component styles; the dark theme colors are CSS variables in [`src/index.css`](src/index.css)                                 |

### Patterns worth knowing

- **Mounting vgplot / mosaic-inputs views.** They build their own DOM, so `useMosaicView(() => ({ element, dispose }), [deps])` mounts them with a React 19 **callback ref with cleanup**. The lint config registers it with `exhaustive-deps`, so its deps are checked like `useCallback`'s. In `dispose`, `detach()` disconnects the view's clients and removes its selection clauses (brushes), so nothing keeps querying or filtering after it's gone.
- **Custom clients with `makeClient`.** Create the client in `useEffect` and call `client.destroy()` in the cleanup. Ignore results that arrive after cleanup (a `stale` flag), and catch errors in `prepare()` yourself: Mosaic doesn't send them to `queryError`.
- **Reading a Selection in React.** Don't copy selection state into `useState`; subscribe to it with `useSyncExternalStore` and the selection's `value` event (see `PresetBar`). The UI then stays in sync however the selection changes.
- **Preset filters as selection clauses.** Each preset group is its own clause `source`, with an empty `clients` set so it filters every view. Updating with a `null` predicate removes the clause.
- **Presets that move a brush.** PresetBar applies each preset through a target (`isActive()` / `set(on)`): `brushTarget` for a range on a charted field, which moves that chart's brush with `publish()` so the rectangle shows it, otherwise `clauseTarget`. The brush code is self-contained in `brushes.ts`: drop the `brushes` prop and presets fall back to clauses. `publish` and `scale` are mosaic-plot internals, not public API, and the brush snaps to pixels, so ranges are approximate (e.g. 4.98-9.02 for 5-9).
- **Switching backends.** Unmount the views first, then `coordinator.clear()` and `coordinator.preaggregator.clear()` before setting the new connector. `useBackend` tags each result with the request it answers (a switch or a retry), so any new request reads as "loading" and unmounts the dashboard before the switch.
- **StrictMode.** In development React mounts everything twice, so the charts' first queries run twice. The cleanups above make that harmless; it doesn't happen in production builds.

## Scripts

| Command             |                                         |
| ------------------- | --------------------------------------- |
| `pnpm dev`          | Start the dev server                    |
| `pnpm build`        | Type-check and build to `dist/`         |
| `pnpm preview`      | Serve the built app                     |
| `pnpm lint`         | Lint with oxlint                        |
| `pnpm format`       | Format all files with oxfmt             |
| `pnpm format:check` | Check formatting without changing files |
