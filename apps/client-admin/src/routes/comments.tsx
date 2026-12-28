import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Empty, ErrorPage, Action, formatDate } from "../components/ModerationUI";
import { requireAdminAccess } from "../lib/auth-guard";
import { comments } from "../server/functions/moderation";
export const Route = createFileRoute("/comments")({
	beforeLoad: requireAdminAccess,
	loader: () => comments(),
	component: Comments,
	errorComponent: ErrorPage,
});
function Comments() {
	const list = Route.useLoaderData();
	const [search, setSearch] = useState("");
	const matching = list.filter((c) => c.content.toLowerCase().includes(search.toLowerCase()));
	return (
		<Page title="Comments">
			<div className="toolbar">
				<input
					aria-label="Search comments"
					placeholder="Search comments..."
					value={search}
					onChange={(e) => setSearch(e.target.value)}
				/>
			</div>
			{!matching.length && <Empty />}
			{matching.map((c) => (
				<article key={c.id}>
					<strong>{c.author?.displayName}</strong>
					<small> · {formatDate(c.createdAt)}</small>
					<p>{c.content}</p>
					<Link to="/posts/$postId" params={{ postId: c.postId }}>
						View post
					</Link>{" "}
					<Action action="delete-comment" id={c.id} danger>
						Delete comment
					</Action>
				</article>
			))}
		</Page>
	);
}
