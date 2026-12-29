import { createHmac } from "node:crypto";
import { client } from "../db";
import { JWT_SECRET } from "../middleware/auth";

const WINDOW = 60_000;

// Atomic database-backed counter shared by every instance and both web apps.
// Global limit bounds storage growth; account keys avoid persisting plaintext email.
export async function checkSharedAuthThrottle(email: string, now = Date.now()) {
	const window = Math.floor(now / WINDOW);
	async function increment(key: string) {
		const result = await client.execute({
			sql: `INSERT INTO auth_attempts(key, window, count) VALUES (?, ?, 1)
				ON CONFLICT(key) DO UPDATE SET
					count = CASE WHEN auth_attempts.window = excluded.window THEN auth_attempts.count + 1 ELSE 1 END,
					window = excluded.window
				RETURNING count`,
			args: [key, window],
		});
		return Number(result.rows[0]?.count);
	}
	const count = await increment("global");
	if (count === 1) {
		await client.execute({ sql: "DELETE FROM auth_attempts WHERE window < ?", args: [window - 1] });
	}
	if (count > 120) throw new Error("Too many authentication requests. Try again later.");
	const key = createHmac("sha256", JWT_SECRET)
		.update(email.trim().toLowerCase().slice(0, 254))
		.digest("hex");
	if ((await increment(key)) > 10) throw new Error("Too many attempts. Try again later.");
}

export async function checkAuthThrottle(email: string) {
	if (process.env.NODE_ENV !== "production") return;
	await checkSharedAuthThrottle(email);
}
