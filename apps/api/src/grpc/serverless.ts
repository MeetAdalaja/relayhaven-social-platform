import {
	AdminService,
	AuthService,
	BookmarksService,
	CommentsService,
	FeedService,
	FollowsService,
	LikesService,
	NotificationsService,
	PostsService,
	SearchService,
	UsersService,
} from "@relayhaven/proto";
import { adminHandler } from "./handlers/admin.handler";
import { authHandler } from "./handlers/auth.handler";
import { bookmarksHandler } from "./handlers/bookmarks.handler";
import { commentsHandler } from "./handlers/comments.handler";
import { feedHandler } from "./handlers/feed.handler";
import { followsHandler } from "./handlers/follows.handler";
import { likesHandler } from "./handlers/likes.handler";
import { notificationsHandler } from "./handlers/notifications.handler";
import { postsHandler } from "./handlers/posts.handler";
import { searchHandler } from "./handlers/search.handler";
import { usersHandler } from "./handlers/users.handler";

import type { MethodInfo } from "@protobuf-ts/runtime-rpc";

const services = [
	[AuthService, authHandler],
	[PostsService, postsHandler],
	[CommentsService, commentsHandler],
	[LikesService, likesHandler],
	[FollowsService, followsHandler],
	[FeedService, feedHandler],
	[SearchService, searchHandler],
	[UsersService, usersHandler],
	[AdminService, adminHandler],
	[NotificationsService, notificationsHandler],
	[BookmarksService, bookmarksHandler],
] as const;

// Only declared protobuf unary methods can be dispatched.
export async function dispatch<I extends object, O extends object>(
	method: MethodInfo<I, O>,
	input: I,
): Promise<O> {
	const service = services.find(([descriptor]) => descriptor.typeName === method.service.typeName);
	if (
		!service ||
		!service[0].methods.some(
			(m) => m.name === method.name && !m.clientStreaming && !m.serverStreaming,
		)
	) {
		throw new Error("Unknown RPC method");
	}
	const declared = service[0].methods.find((m) => m.name === method.name)!;
	const handlers = service[1] as unknown as Record<string, (request: I) => Promise<O>>;
	return handlers[declared.localName](input);
}
