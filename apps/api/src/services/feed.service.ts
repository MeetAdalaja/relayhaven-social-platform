import { desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "../db";
import { postCardFields, pageSize, pageOffset } from "./post-card";

const { posts, users, follows } = schema;

interface FeedOptions {
	limit?: number;
	offset?: number;
	userId?: string;
}

export async function getHomeFeed(userId: string, options: FeedOptions = {}) {
	const limit = pageSize(options.limit);
	const offset = pageOffset(options.offset);

	// Get users that the current user follows
	const following = await db
		.select({ followingId: follows.followingId })
		.from(follows)
		.where(eq(follows.followerId, userId));

	const followingIds = following.map((f) => f.followingId);

	// Include the user's own posts as well
	const userIds = [...followingIds, userId];

	if (userIds.length === 0) {
		return [];
	}

	const result = await db
		.select(postCardFields(userId))
		.from(posts)
		.leftJoin(users, eq(posts.authorId, users.id))
		.where(inArray(posts.authorId, userIds))
		.orderBy(desc(posts.createdAt), desc(posts.id))
		.limit(limit)
		.offset(offset);

	return result;
}

export async function getExploreFeed(options: FeedOptions = {}) {
	const limit = pageSize(options.limit);
	const offset = pageOffset(options.offset);

	const result = await db
		.select(postCardFields(options.userId))
		.from(posts)
		.leftJoin(users, eq(posts.authorId, users.id))
		.orderBy(desc(posts.createdAt), desc(posts.id))
		.limit(limit)
		.offset(offset);

	return result;
}
