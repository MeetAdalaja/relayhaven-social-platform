import * as schema from "@relayhaven/db-schema";
import { createClient as createRemoteClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql";

if (process.env.NODE_ENV === "production" && !process.env.DATABASE_URL) {
	throw new Error("DATABASE_URL is required in production");
}
const url = process.env.DATABASE_URL || "file:./relayhaven.db";
if (
	process.env.VERCEL === "1" &&
	(!/^(libsql|https):\/\//.test(url) || !process.env.DATABASE_AUTH_TOKEN)
) {
	throw new Error("Vercel requires a remote DATABASE_URL and DATABASE_AUTH_TOKEN");
}
// Remote connections use the portable HTTP client, not native SQLite binaries.
const isRemote = /^(libsql|https):\/\//.test(url);
export const client = isRemote
	? createRemoteClient({
			url: url.replace(/^libsql:/, "https:"),
			authToken: process.env.DATABASE_AUTH_TOKEN,
		})
	: (await import("@libsql/client")).createClient({ url });

if ((process.env.DATABASE_URL || "file:").startsWith("file:")) {
	await client.execute("PRAGMA foreign_keys = ON");
	await client.execute("PRAGMA journal_mode = WAL");
	await client.execute("PRAGMA busy_timeout = 5000");
}
export const db = drizzle(client, { schema });

export { schema };
