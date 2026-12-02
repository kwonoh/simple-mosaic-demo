import { useEffect, useState } from "react";
import * as vg from "@uwdata/vgplot";
import { CREATE_TABLE_SQL } from "./data";

export type Backend = "wasm" | "rest";

export const BACKENDS: { id: Backend; label: string }[] = [
  { id: "wasm", label: "DuckDB-WASM" },
  { id: "rest", label: "REST (localhost:3000)" },
];

// Connectors don't touch a database until their first query.
const createConnectors = () => ({
  wasm: new vg.DuckDBWASMConnector(),
  rest: new vg.RestConnector({ uri: "http://localhost:3000/" }),
});

// Kept in Vite's hot-reload data so editing this file reuses them, like the
// global coordinator they attach to (in production this is a plain object).
const cache: {
  connectors?: ReturnType<typeof createConnectors>;
  // One table load per backend, so switching back (or React StrictMode's
  // double effects) doesn't load the data again.
  tableLoads?: Map<Backend, Promise<unknown>>;
} = import.meta.hot?.data ?? {};
const connectors = (cache.connectors ??= createConnectors());
const tableLoads = (cache.tableLoads ??= new Map<Backend, Promise<unknown>>());

const activate = (backend: Backend) => {
  const coordinator = vg.coordinator();
  const connector = connectors[backend];

  if (coordinator.databaseConnector() !== connector) {
    // Clients, cached results and pre-aggregates belong to the old database.
    coordinator.clear();
    coordinator.preaggregator.clear();
    coordinator.databaseConnector(connector);
  }

  if (!tableLoads.has(backend)) {
    const load = coordinator.exec(CREATE_TABLE_SQL);
    load.catch(() => tableLoads.delete(backend)); // let Retry load again
    tableLoads.set(backend, load);
  }
  return tableLoads.get(backend)!;
};

type BackendStatus = { state: "loading" } | { state: "ready" } | { state: "error"; error: string };

type BackendRequest = { backend: Backend };

export const useBackend = () => {
  // A new object per request, so a retry of the same backend is new too.
  const [request, setRequest] = useState<BackendRequest>({ backend: "wasm" });
  const [result, setResult] = useState<{
    request: BackendRequest;
    status: BackendStatus;
  }>();

  useEffect(() => {
    let stale = false;
    const done = (status: BackendStatus) => {
      if (!stale) setResult({ request, status });
    };
    activate(request.backend)
      .then(() => done({ state: "ready" }))
      .catch((err) => done({ state: "error", error: String(err) }));
    return () => {
      stale = true;
    };
  }, [request]);

  // Until the current request finishes, the status is "loading". So any
  // backend change unmounts the dashboard (disconnecting its clients) in the
  // same render, before activate() switches the coordinator's database.
  const status: BackendStatus = result?.request === request ? result.status : { state: "loading" };

  return {
    backend: request.backend,
    status,
    switchTo: (backend: Backend) => setRequest({ backend }),
    retry: () => setRequest({ ...request }),
  };
};
