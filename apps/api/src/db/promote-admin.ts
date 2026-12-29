import { eq } from "drizzle-orm";
import { db, schema, client } from "./index";

try {
	const email = process.argv[2]?.trim().toLowerCase();
	if (!email)
		throw new Error("Usage: pnpm --filter @relayhaven/api admin:promote email@example.com");
	const user = await db.select().from(schema.users).where(eq(schema.users.email, email)).get();
	if (!user || user.bannedAt) throw new Error("Register an active account first");
	await db.update(schema.users).set({ role: "admin" }).where(eq(schema.users.id, user.id));
	console.log("Admin role assigned. Sign in to the admin app.");
} finally {
	client.close();
}
