import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

/**
 * Generate a simple ID
 */
export function generateId(): string {
	return randomUUID();
}

/**
 * Hash passwords with a unique salt and memory-hard scrypt
 */
export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16).toString("hex");
	const key = (await derive(password, salt, 64)) as Buffer;
	return `scrypt:${salt}:${key.toString("hex")}`;
}

/**
 * Verify password against hash
 */
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
	if (/^[a-f0-9]{64}$/.test(hashedPassword)) {
		const legacy = createHash("sha256")
			.update(password + "salt")
			.digest();
		return timingSafeEqual(legacy, Buffer.from(hashedPassword, "hex"));
	}
	const match = /^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/.exec(hashedPassword);
	if (!match) return false;
	const key = (await derive(password, match[1], 64)) as Buffer;
	return timingSafeEqual(key, Buffer.from(match[2], "hex"));
}

/**
 * Convert Date to protobuf Timestamp
 */
export function toProtoTimestamp(date: Date): { seconds: bigint; nanos: number } {
	const ms = date.getTime();
	return {
		seconds: BigInt(Math.floor(ms / 1000)),
		nanos: (ms % 1000) * 1000000,
	};
}

/**
 * Convert protobuf Timestamp to Date
 */
export function fromProtoTimestamp(timestamp: { seconds: bigint; nanos: number }): Date {
	return new Date(Number(timestamp.seconds) * 1000 + timestamp.nanos / 1000000);
}
