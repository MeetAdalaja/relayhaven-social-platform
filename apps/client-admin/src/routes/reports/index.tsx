import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Empty, ErrorPage, Action, formatDate } from "../../components/ModerationUI";
import { requireAdminAccess } from "../../lib/auth-guard";
import { reports } from "../../server/functions/moderation";
export const Route = createFileRoute("/reports/")({
	beforeLoad: requireAdminAccess,
	loader: () => reports(),
	component: Reports,
	errorComponent: ErrorPage,
});
function Reports() {
	const list = Route.useLoaderData();
	const [status, setStatus] = useState("pending");
	const matching = list.filter((r) => !status || r.status === status);
	return (
		<Page title="Reports">
			<div className="toolbar">
				<select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
					<option value="">All</option>
					{["pending", "reviewed", "actioned", "dismissed"].map((s) => (
						<option key={s}>{s}</option>
					))}
				</select>
			</div>
			{!matching.length && <Empty>No reports for this status.</Empty>}
			{matching.map((r) => (
				<article key={r.id}>
					<h2>
						{r.targetType} report · {r.status}
					</h2>
					<p>{r.reason}</p>
					<small>
						@{r.reporterUsername} · {formatDate(r.createdAt)}
					</small>
					<p>
						{r.targetType === "post" ? (
							<Link to="/posts/$postId" params={{ postId: r.targetId }}>
								View post
							</Link>
						) : r.targetType === "user" ? (
							<Link to="/users/$userId" params={{ userId: r.targetId }}>
								View user
							</Link>
						) : (
							<Link to="/comments">View comments</Link>
						)}
					</p>
					{r.status === "pending" && (
						<>
							<Action action="dismiss" id={r.id}>
								Dismiss
							</Action>
							<Action action="review" id={r.id}>
								Mark reviewed
							</Action>
							<Action
								action={r.targetType === "user" ? "ban_user" : "remove_content"}
								id={r.id}
								danger
							>
								Take action
							</Action>
						</>
					)}
				</article>
			))}
		</Page>
	);
}
