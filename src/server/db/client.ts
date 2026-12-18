import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let queryClient: ReturnType<typeof postgres> | undefined;
let database: PostgresJsDatabase<typeof schema> | undefined;

export type SqlClient = ReturnType<typeof postgres>;

export function getSql(): SqlClient {
  if (!queryClient) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set");
    }
    queryClient = postgres(url, { max: 10 });
    database = drizzle(queryClient, { schema });
  }
  return queryClient;
}

export function getDb(): PostgresJsDatabase<typeof schema> {
  if (!database) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set");
    }
    queryClient = postgres(url, { max: 10 });
    database = drizzle(queryClient, { schema });
  }
  return database;
}

export async function closeDb(): Promise<void> {
  if (queryClient) {
    await queryClient.end({ timeout: 5 });
    queryClient = undefined;
    database = undefined;
  }
}
