import {
	AdminServiceClient,
	AuthServiceClient,
	BookmarksServiceClient,
	CommentsServiceClient,
	FeedServiceClient,
	FollowsServiceClient,
	LikesServiceClient,
	NotificationsServiceClient,
	PostsServiceClient,
	SearchServiceClient,
	UsersServiceClient,
} from "@relayhaven/proto";
import { ChannelCredentials } from "@grpc/grpc-js";
import type { RpcTransport } from "@protobuf-ts/runtime-rpc";
import { GrpcTransport } from "@protobuf-ts/grpc-transport";

export interface RelayHavenClientConfig {
	host: string;
	secure?: boolean;
}

export interface RelayHavenClient {
	auth: AuthServiceClient;
	posts: PostsServiceClient;
	comments: CommentsServiceClient;
	likes: LikesServiceClient;
	follows: FollowsServiceClient;
	feed: FeedServiceClient;
	search: SearchServiceClient;
	users: UsersServiceClient;
	admin: AdminServiceClient;
	notifications: NotificationsServiceClient;
	bookmarks: BookmarksServiceClient;
	transport: RpcTransport;
}

/**
 * Creates a gRPC client for the RelayHaven API
 */
export function createRelayHavenClient(config: RelayHavenClientConfig): RelayHavenClient {
	const { host, secure = false } = config;

	const channelCredentials = secure
		? ChannelCredentials.createSsl()
		: ChannelCredentials.createInsecure();

	const transport = new GrpcTransport({
		host,
		channelCredentials,
		timeout: 10000,
	});

	return createClientWithTransport(transport);
}

export function createClientWithTransport(transport: RpcTransport): RelayHavenClient {
	return {
		auth: new AuthServiceClient(transport),
		posts: new PostsServiceClient(transport),
		comments: new CommentsServiceClient(transport),
		likes: new LikesServiceClient(transport),
		follows: new FollowsServiceClient(transport),
		feed: new FeedServiceClient(transport),
		search: new SearchServiceClient(transport),
		users: new UsersServiceClient(transport),
		admin: new AdminServiceClient(transport),
		notifications: new NotificationsServiceClient(transport),
		bookmarks: new BookmarksServiceClient(transport),
		transport,
	};
}

/**
 * Default API host for development
 */
export const DEFAULT_GRPC_HOST = "localhost:50051";
