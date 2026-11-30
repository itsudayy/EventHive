import { Pool, types } from "pg";
import { env } from "./env";

types.setTypeParser(1114, (val: string) => new Date(`${val.replace(" ", "T")}Z`));

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
});
