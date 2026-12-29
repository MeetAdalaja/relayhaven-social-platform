import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Empty, ErrorPage, Action, formatDate } from "../../components/ModerationUI";
import { requireAdminAccess } from "../../lib/auth-guard";
import { posts } from "../../server/functions/moderation";
export const Route = createFileRoute("/posts/")({
	beforeLoad: requireAdminAccess,
	loader: () => posts(),
	component: Posts,
	errorComponent: ErrorPage,
});
function Posts() {
	const list = Route.useLoaderData();
	const [search, setSearch] = useState("");
	const matching = list.filter((p) => p.content.toLowerCase().includes(search.toLowerCase()));
	return (
		<Page title="Posts">
			<div className="toolbar">
				<input
					aria-label="Search posts"
					placeholder="Search posts..."
					value={search}
					onChange={(e) => setSearch(e.target.value)}
				/>
			</div>
			{!matching.length && <Empty />}
			{matching.map((p) => (
				<article key={p.id}>
					<h2>{p.author?.displayName || "Unknown author"}</h2>
					<small>
						{formatDate(p.createdAt)} · {p.likeCount} likes · {p.commentCount} comments
					</small>
					<p>{p.content}</p>
					<Link to="/posts/$postId" params={{ postId: p.id }}>
						View post
					</Link>{" "}
					<Action action="delete-post" id={p.id} danger>
						Delete post
					</Action>
				</article>
			))}
		</Page>
	);
}
