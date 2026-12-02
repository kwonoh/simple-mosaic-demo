import { Table as MosaicTable } from "@uwdata/mosaic-inputs";
import * as vg from "@uwdata/vgplot";
import { detach } from "./detach";
import { useMosaicView } from "./useMosaicView";

type Props = { table: string; selection: vg.Selection };

const formatHour = (v: number | null) => {
  if (v == null) return "";
  const minutes = Math.round(v * 60);
  const hh = String(Math.floor(minutes / 60) % 24).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  return `${hh}:${mm}`;
};

export const Table = ({ table, selection }: Props) => {
  const mount = useMosaicView(() => {
    const client = new MosaicTable({
      from: table,
      filterBy: selection,
      columns: ["date", "time", "dep_delay", "delay", "distance"],
      format: { time: formatHour },
      width: 560,
    });
    vg.coordinator().connect(client);
    return {
      element: client.element,
      dispose: () => detach(selection, [client]),
    };
  }, [table, selection]);

  return (
    <div className="table">
      <h3>Raw Data</h3>
      <p className="table-note">
        time = departure time · dep_delay / delay = departure / arrival delay (min, arrival clamped
        to -60…180) · distance in miles. Click a header to sort.
      </p>
      {/* Sized by CSS to match the charts' height; the table fills it. */}
      <div ref={mount} className="table-host" />
    </div>
  );
};
