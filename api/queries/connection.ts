import { AsyncLocalStorage } from "node:async_hooks";
import { drizzle } from "drizzle-orm/mysql2";
import { env } from "../lib/env";
import * as schema from "@db/schema";
import * as relations from "@db/relations";

const fullSchema = { ...schema, ...relations };

let instance: ReturnType<typeof drizzle<typeof fullSchema>>;

type Tx = Parameters<Parameters<typeof instance.transaction>[0]>[0];
const context = new AsyncLocalStorage<Tx>();

// Nested account setup helpers share the transaction of this request only.
export function inAccountTransaction<T>(work: (tx: Tx) => Promise<T>) {
  return getDb().transaction(tx => context.run(tx, () => work(tx)));
}

export function getDb() {
  const tx = context.getStore();
  if (tx) return tx;
  if (!/^mysql:\/\//i.test(env.databaseUrl)) {
    throw Object.assign(new Error("Expected a MySQL connection URL"), {code: "DB_URL_INVALID"});
  }
  if (!instance) {
    instance = drizzle(env.databaseUrl, {
      mode: "planetscale",
      schema: fullSchema,
    });
  }
  return instance;
}
