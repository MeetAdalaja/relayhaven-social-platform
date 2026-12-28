import { eq } from "drizzle-orm";
import { db, schema } from "../db";
import { type AuthContext, createSessionToken } from "../middleware/auth";
import { generateId, hashPassword, verifyPassword } from "./utils";

const { users } = schema;

export interface RegisterInput {
	email: string;
	username: string;
	displayName: string;
	password: string;
}

export interface LoginInput {
	email: string;
	password: string;
}

export async function registerUser(input: RegisterInput) {
	input = {
		...input,
		email: input.email.trim().toLowerCase(),
		username: input.username.trim(),
		displayName: input.displayName.trim(),
	};
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) || input.email.length > 254)
		throw new Error("Invalid email");
	if (!/^[a-zA-Z0-9_]{3,30}$/.test(input.username))
		throw new Error("Username must be 3–30 letters, numbers or underscores");
	if (!input.displayName || input.displayName.length > 80) throw new Error("Invalid display name");
	if (input.password.length < 8 || input.password.length > 128)
		throw new Error("Password must be 8–128 characters");
	// Check if email already exists
	const existingEmail = await db.select().from(users).where(eq(users.email, input.email)).get();

	if (existingEmail) {
		throw new Error("User with this email already exists");
	}

	// Check if username already exists
	const existingUsername = await db
		.select()
		.from(users)
		.where(eq(users.username, input.username))
		.get();

	if (existingUsername) {
		throw new Error("Username already taken");
	}

	// Hash password
	const passwordHash = await hashPassword(input.password);

	// Create user
	const userId = generateId();
	await db.insert(users).values({
		id: userId,
		email: input.email,
		username: input.username,
		displayName: input.displayName,
		passwordHash,
		role: "user",
	});

	// Create session token
	const sessionToken = createSessionToken({
		userId,
		username: input.username,
		role: "user",
	});

	return { userId, sessionToken };
}

export async function loginUser(input: LoginInput) {
	// Find user by email
	const user = await db
		.select()
		.from(users)
		.where(eq(users.email, input.email.trim().toLowerCase()))
		.get();

	if (!user) {
		throw new Error("Invalid email or password");
	}

	// Check if user is banned
	if (user.bannedAt) {
		throw new Error(`Account banned: ${user.bannedReason || "No reason provided"}`);
	}

	// Verify password
	if (input.password.length > 128) throw new Error("Invalid email or password");
	const valid = await verifyPassword(input.password, user.passwordHash);
	if (!valid) {
		throw new Error("Invalid email or password");
	}

	if (!user.passwordHash.startsWith("scrypt:")) {
		await db
			.update(users)
			.set({ passwordHash: await hashPassword(input.password) })
			.where(eq(users.id, user.id));
	}
	// Create session token
	const sessionToken = createSessionToken(
		{
			userId: user.id,
			username: user.username,
			role: user.role as AuthContext["role"],
		},
		user.role === "user" ? undefined : 8 * 60 * 60,
	);

	return { userId: user.id, sessionToken };
}

export async function getCurrentUser(userId: string) {
	const user = await db
		.select({
			id: users.id,
			email: users.email,
			username: users.username,
			displayName: users.displayName,
			avatarUrl: users.avatarUrl,
			bio: users.bio,
			role: users.role,
			createdAt: users.createdAt,
		})
		.from(users)
		.where(eq(users.id, userId))
		.get();

	if (!user) {
		throw new Error("User not found");
	}

	return user;
}
