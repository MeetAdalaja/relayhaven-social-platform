import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db, client } from "./index";

try {
	await migrate(db, {
		migrationsFolder: fileURLToPath(new URL("../../../../db/migrations", import.meta.url)),
	});
	console.log("Database migrations applied");
} finally {
	client.close();
}
