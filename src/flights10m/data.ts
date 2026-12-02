export const TABLE = "flights10m";

const PARQUET_URL = "https://pub-1da360b43ceb401c809f68ca37c7f8a4.r2.dev/data/flights-10m.parquet";

export const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS ${TABLE} AS
  SELECT GREATEST(-60, LEAST(ARR_DELAY, 180))::DOUBLE AS delay,
         DISTANCE AS distance,
         DEP_TIME AS time,
         DEP_DELAY AS dep_delay,
         FL_DATE AS date
  FROM '${PARQUET_URL}'`;
