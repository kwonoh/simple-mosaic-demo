import { useEffect, useState } from "react";
import { makeClient } from "@uwdata/mosaic-core";
import * as vg from "@uwdata/vgplot";

type Props = { table: string; selection: vg.Selection };

type CountState = {
  total: number | null;
  filtered: number | null;
  isPending: boolean;
  totalError: string | null;
  filteredError: string | null;
};

const INITIAL: CountState = {
  total: null,
  filtered: null,
  isPending: false,
  totalError: null,
  filteredError: null,
};

const countQuery = (table: string) => vg.Query.from(table).select({ count: vg.count() });

const readCount = (result: unknown): number | null => {
  const row = (result as { get(i: number): { count?: number } | undefined }).get(0);
  return row?.count == null ? null : Number(row.count);
};

const format = (n: number | null) => (n == null ? "…" : n.toLocaleString());

export const Count = ({ table, selection }: Props) => {
  const [state, setState] = useState(INITIAL);
  const { total, filtered, isPending, totalError, filteredError } = state;

  useEffect(() => {
    // Results that arrive after cleanup belong to old props: ignore them.
    let stale = false;
    const set = (patch: Partial<CountState>) => {
      if (!stale) setState((s) => ({ ...s, ...patch }));
    };

    const coordinator = vg.coordinator();
    const client = makeClient({
      coordinator,
      selection,
      // Mosaic doesn't send prepare() errors to queryError, so catch here.
      prepare: () =>
        coordinator
          .query(countQuery(table))
          .then((result) => set({ total: readCount(result) }))
          .catch((err) => set({ totalError: String(err) })),
      query: (filter) => countQuery(table).where(filter),
      queryResult: (data) =>
        set({
          filtered: readCount(data),
          isPending: false,
          filteredError: null,
        }),
      queryPending: () => set({ isPending: true }),
      queryError: (err) => set({ filtered: null, isPending: false, filteredError: String(err) }),
    });
    return () => {
      stale = true;
      client.destroy();
      setState(INITIAL);
    };
  }, [table, selection]);

  const error = totalError ?? filteredError;
  return (
    <div className="count">
      <strong>{format(filtered)}</strong> / {format(total)} flights selected
      {isPending && <span className="count-pending"> (updating)</span>}
      {error && <span className="flights-error"> (error: {error})</span>}
    </div>
  );
};
