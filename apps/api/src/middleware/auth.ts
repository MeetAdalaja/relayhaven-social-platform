import type { GrpcSessionPayload } from "@relayhaven/shared-types";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db, schema } from "../db";

const JWT_SECRET = process.env.GRPC_JWT_SECRET || "local-development-only-grpc-secret";
if (
	process.env.NODE_ENV === "production" &&
	(!process.env.GRPC_JWT_SECRET || JWT_SECRET.length < 32)
) {
	throw new Error("GRPC_JWT_SECRET must be at least 32 characters in production");
}

export interface AuthContext {
	userId: string;
	username: string;
	role: "user" | "admin" | "moderator";
}

/**
 * Validates a session token and returns the auth context
 */
export async function validateSessionToken(token: string): Promise<AuthContext> {
	try {
		const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as GrpcSessionPayload;
		const user = await db
			.select()
			.from(schema.users)
			.where(eq(schema.users.id, decoded.userId))
			.get();
		if (!user || user.bannedAt) throw new Error("Account unavailable");
		return { userId: user.id, username: user.username, role: user.role };
	} catch (error) {
		throw new Error("Invalid or expired session token");
	}
}

/**
 * Creates a session token from auth context
 */
export function createSessionToken(
	context: AuthContext,
	expiresInSeconds: number = 7 * 24 * 60 * 60,
): string {
	return jwt.sign(
		{
			userId: context.userId,
			username: context.username,
			role: context.role,
		},
		JWT_SECRET,
		{ expiresIn: expiresInSeconds },
	);
}

/**
 * Requires authentication - throws if token is invalid
 */
export async function requireAuth(token: string | undefined): Promise<AuthContext> {
	if (!token) {
		throw new Error("Authentication required");
	}
	return validateSessionToken(token);
}

/**
 * Requires admin or moderator role
 */
export function requireAdmin(context: AuthContext): void {
	if (context.role !== "admin" && context.role !== "moderator") {
		throw new Error("Admin access required");
	}
}

/**
 * Requires admin role specifically
 */
export function requireSuperAdmin(context: AuthContext): void {
	if (context.role !== "admin") {
		throw new Error("Super admin access required");
	}
}

export { JWT_SECRET };
