import { useSession } from "@tanstack/react-start/server";

export interface SessionData {
	userId: string;
	sessionToken: string;
	username: string;
}

function sessionSecret() {
	const secret = process.env.SESSION_SECRET;
	if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
		throw new Error("SESSION_SECRET must be at least 32 characters in production");
	}
	return secret || "local-development-only-client-user-secret";
}

export function useAppSession() {
	return useSession<SessionData>({
		password: sessionSecret(),
		name: "relayhaven-session",
		cookie: {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "lax",
			maxAge: 60 * 60 * 24 * 7, // 7 days
		},
	});
}

export async function getSessionData(): Promise<SessionData | null> {
	const session = await useAppSession();
	if (!session.data.userId || !session.data.sessionToken) {
		return null;
	}
	return session.data as SessionData;
}

export async function setSessionData(data: SessionData): Promise<void> {
	const session = await useAppSession();
	await session.update(data);
}

export async function clearSessionData(): Promise<void> {
	const session = await useAppSession();
	await session.clear();
}

export async function requireAuth(): Promise<SessionData> {
	const session = await getSessionData();
	if (!session) {
		throw new Error("Unauthorized");
	}
	return session;
}
