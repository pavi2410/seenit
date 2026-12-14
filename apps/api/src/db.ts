import { SQL } from "bun";
if (process.env.NODE_ENV === "production" && !process.env.DATABASE_URL)
  throw Error("DATABASE_URL required");
export const connectionString =
  process.env.DATABASE_URL || "postgres://postgres:seenit_local@127.0.0.1:55437/seenit";
export const db = new SQL(connectionString);
