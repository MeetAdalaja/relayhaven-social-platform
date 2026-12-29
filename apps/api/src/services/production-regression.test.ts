import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createTestUser, createTestPost } from "../../tests/helpers";
import { db, schema } from "../db";
import { createSessionToken, validateSessionToken } from "../middleware/auth";
import { loginUser } from "./auth.service";
import { toggleBookmark, getBookmarkedPosts } from "./bookmarks.service";
import { getExploreFeed } from "./feed.service";
import { togglePostLike } from "./likes.service";
import { extractMentions } from "./mentions.service";
import { createComment } from "./comments.service";
import { hashPassword, verifyPassword } from "./utils";
import { updateUserRole } from "./admin.service";

describe("production regressions", () => {
	it("salts password hashes and upgrades legacy passwords on login", async () => {
		const password = "secure-test-password";
		const first = await hashPassword(password);
		expect(first).not.toEqual(await hashPassword(password));
		expect(await verifyPassword(password, first)).toBe(true);
		expect(await verifyPassword("wrong", first)).toBe(false);
		const user = await createTestUser({ password });
		await db
			.update(schema.users)
			.set({
				passwordHash: createHash("sha256")
					.update(password + "salt")
					.digest("hex"),
			})
			.where(eq(schema.users.id, user.id));
		await loginUser({ email: user.email, password });
		const updated = await db.select().from(schema.users).where(eq(schema.users.id, user.id)).get();
		expect(updated?.passwordHash).toMatch(/^scrypt:/);
	});
	it("rejects banned sessions and takes roles from the DB, not the token", async () => {
		const user = await createTestUser();
		const token = createSessionToken({ userId: user.id, username: user.username, role: "admin" });
		expect((await validateSessionToken(token)).role).toBe("user");
		await db.update(schema.users).set({ bannedAt: new Date() }).where(eq(schema.users.id, user.id));
		await expect(validateSessionToken(token)).rejects.toThrow();
	});
	it("returns viewer state consistently across feed and bookmarks", async () => {
		const user = await createTestUser();
		const post = await createTestPost(user.id);
		await togglePostLike(post, user.id);
		await toggleBookmark(post, user.id);
		expect((await getExploreFeed({ userId: user.id }))[0]).toMatchObject({
			id: post,
			isLiked: true,
			isBookmarked: true,
			likeCount: 1,
		});
		expect((await getBookmarkedPosts(user.id, user.id))[0]).toMatchObject({
			id: post,
			isLiked: true,
			isBookmarked: true,
		});
		expect((await getExploreFeed())[0]).toMatchObject({ isLiked: false, isBookmarked: false });
	});
	it("ignores email-like mentions and deduplicates valid names", () => {
		expect(extractMentions("@alice contact alice@example.com, (@bob) @alice")).toEqual([
			"alice",
			"bob",
		]);
	});
	it("rejects cross-post comment replies", async () => {
		const user = await createTestUser();
		const a = await createTestPost(user.id);
		const b = await createTestPost(user.id);
		const parent = await createComment({ postId: a, authorId: user.id, content: "Parent" });
		await expect(
			createComment({ postId: b, authorId: user.id, content: "Reply", parentId: parent.commentId }),
		).rejects.toThrow();
	});
	it("prevents moderators from granting themselves admin", async () => {
		const moderator = await createTestUser({ role: "moderator" });
		await expect(updateUserRole(moderator.id, "admin", moderator.id)).rejects.toThrow(
			"Super admin",
		);
	});
});
