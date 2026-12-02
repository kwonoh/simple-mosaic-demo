import { BACKENDS, type Backend } from "./backends";

type Props = { value: Backend; onChange: (backend: Backend) => void };

export const BackendSelect = ({ value, onChange }: Props) => (
  <label className="backend-select">
    Backend:{" "}
    <select value={value} onChange={(e) => onChange(e.target.value as Backend)}>
      {BACKENDS.map(({ id, label }) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </select>
  </label>
);
