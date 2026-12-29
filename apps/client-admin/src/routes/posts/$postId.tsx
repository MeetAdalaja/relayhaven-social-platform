import { createFileRoute, Link } from "@tanstack/react-router";
import { Page, ErrorPage, Action, formatDate } from "../../components/ModerationUI";
import { requireAdminAccess } from "../../lib/auth-guard";
import { postDetail, comments, reports } from "../../server/functions/moderation";
export const Route = createFileRoute("/posts/$postId")({
	beforeLoad: requireAdminAccess,
	loader: async ({ params }) => ({
		post: await postDetail({ data: params.postId }),
		comments: (await comments()).filter((c) => c.postId === params.postId),
		reports: (await reports()).filter(
			(r) => r.targetType === "post" && r.targetId === params.postId,
		),
	}),
	component: Post,
	errorComponent: ErrorPage,
});
function Post() {
	const { post: p, comments, reports } = Route.useLoaderData();
	return (
		<Page title="Post Details">
			<p>
				<Link to="/posts">Back to posts</Link>
			</p>
			<article>
				<h2>{p.author?.displayName}</h2>
				<small>
					{formatDate(p.createdAt)} · {p.likeCount} likes · {p.commentCount} comments
				</small>
				<p>{p.content}</p>
				<Action action="delete-post" id={p.id} danger>
					Delete post
				</Action>
			</article>
			<h2>Reports ({reports.length})</h2>
			{reports.map((r) => (
				<article key={r.id}>
					{r.reason} · {r.status}
				</article>
			))}
			<h2>Comments ({comments.length})</h2>
			{comments.map((c) => (
				<article key={c.id}>
					<strong>{c.author?.displayName}</strong>
					<p>{c.content}</p>
					<Action action="delete-comment" id={c.id} danger>
						Delete comment
					</Action>
				</article>
			))}
		</Page>
	);
}
