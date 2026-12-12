import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// node-postgres parses PostgreSQL DATE values as JavaScript Date objects by
// default. Keep calendar dates as their original YYYY-MM-DD strings instead.
pg.types.setTypeParser(1082, (value: string) => value);

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

export * from "./schema";
