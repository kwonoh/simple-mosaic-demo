import { useState } from "react";
import * as vg from "@uwdata/vgplot";
import { TABLE } from "./data";
import { Count } from "./Count";
import type { Brushes } from "./brushes";
import { Histograms } from "./Histograms";
import { PresetBar } from "./PresetBar";
import { Table } from "./Table";

export const Dashboard = () => {
  const [selection] = useState(() => vg.Selection.crossfilter());
  const [brushes] = useState<Brushes>(() => new Map());

  return (
    <>
      <PresetBar selection={selection} brushes={brushes} />
      <Count table={TABLE} selection={selection} />
      <div className="dashboard-views">
        <Histograms table={TABLE} selection={selection} brushes={brushes} />
        <Table table={TABLE} selection={selection} />
      </div>
    </>
  );
};
