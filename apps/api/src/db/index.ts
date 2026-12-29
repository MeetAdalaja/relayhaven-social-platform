import * as schema from "@relayhaven/db-schema";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

if (process.env.NODE_ENV === "production" && !process.env.DATABASE_URL) {
	throw new Error("DATABASE_URL is required in production");
}
export const client = createClient({
	url: process.env.DATABASE_URL || "file:./relayhaven.db",
});

if ((process.env.DATABASE_URL || "file:").startsWith("file:")) {
	await client.execute("PRAGMA foreign_keys = ON");
	await client.execute("PRAGMA journal_mode = WAL");
	await client.execute("PRAGMA busy_timeout = 5000");
}
export const db = drizzle(client, { schema });

export { schema };
