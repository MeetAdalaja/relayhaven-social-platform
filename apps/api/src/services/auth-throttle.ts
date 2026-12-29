// Single-instance safety net; the deployment edge should also enforce per-IP limits.
const attempts = new Map<string, { count: number; expires: number }>();
const WINDOW = 60_000;
let total = 0;
let globalExpiry = 0;
export function checkAuthThrottle(email: string) {
	if (process.env.NODE_ENV !== "production") return;
	const now = Date.now();
	if (now >= globalExpiry) {
		total = 0;
		globalExpiry = now + WINDOW;
		for (const [key, value] of attempts) if (value.expires <= now) attempts.delete(key);
	}
	if (++total > 120) throw new Error("Too many authentication requests. Try again later.");
	const key = email.trim().toLowerCase().slice(0, 254);
	let value = attempts.get(key);
	if (!value || value.expires <= now) {
		value = { count: 0, expires: now + WINDOW };
		attempts.set(key, value);
	}
	if (++value.count > 10) throw new Error("Too many attempts. Try again later.");
}
