import { sql } from "drizzle-orm";
import { schema } from "../db";

const { posts, users, likes, comments, bookmarks } = schema;

// One view-ready query per page; no per-card RPCs or database round trips.
export function postCardFields(viewerId?: string) {
	return {
		id: posts.id,
		content: posts.content,
		createdAt: posts.createdAt,
		updatedAt: posts.updatedAt,
		author: {
			id: users.id,
			username: users.username,
			displayName: users.displayName,
			avatarUrl: users.avatarUrl,
		},
		likeCount: sql<number>`(select count(*) from ${likes} where ${likes.postId} = ${posts.id})`,
		commentCount: sql<number>`(select count(*) from ${comments} where ${comments.postId} = ${posts.id})`,
		isLiked:
			sql<number>`exists(select 1 from ${likes} where ${likes.postId} = ${posts.id} and ${likes.userId} = ${viewerId ?? null})`.mapWith(
				Boolean,
			),
		isBookmarked:
			sql<number>`exists(select 1 from ${bookmarks} where ${bookmarks.postId} = ${posts.id} and ${bookmarks.userId} = ${viewerId ?? null})`.mapWith(
				Boolean,
			),
	};
}

export function pageSize(limit = 20) {
	return Math.min(100, Math.max(1, limit || 20));
}
export function pageOffset(offset = 0) {
	return Math.max(0, offset);
}
