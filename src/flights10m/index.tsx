// React port of the "Cross-Filter Flights (10M)" example
// (mosaic/specs/ts/flights-10m.ts). See README.md for a code tour.
import { BackendSelect } from "./BackendSelect";
import { BACKENDS, useBackend } from "./backends";
import { Dashboard } from "./Dashboard";
import "./index.css";

export const Flights10m = () => {
  const { backend, status, switchTo, retry } = useBackend();
  const backendLabel = BACKENDS.find((b) => b.id === backend)?.label;

  return (
    <div className="flights">
      <h2>Cross-Filter Flights (10M)</h2>
      <p>
        Histograms showing arrival delay, departure time, and distance flown for 10 million flights.
        Brush any chart to filter the others.
      </p>
      <BackendSelect value={backend} onChange={switchTo} />
      {status.state === "loading" && <p>Loading 10M flights…</p>}
      {status.state === "error" && (
        <p className="flights-error">
          Failed to load data from {backendLabel}: {status.error}{" "}
          <button type="button" className="button" onClick={retry}>
            Retry
          </button>
        </p>
      )}
      {/* Keyed by backend: a fresh selection and clients per backend. */}
      {status.state === "ready" && <Dashboard key={backend} />}
    </div>
  );
};
