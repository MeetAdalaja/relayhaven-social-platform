import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Empty, ErrorPage, formatDate } from "../components/ModerationUI";
import { requireAdminAccess } from "../lib/auth-guard";
import { audit } from "../server/functions/moderation";
export const Route = createFileRoute("/audit")({
	beforeLoad: requireAdminAccess,
	loader: () => audit(),
	component: Audit,
	errorComponent: ErrorPage,
});
function Audit() {
	const list = Route.useLoaderData();
	const [search, setSearch] = useState("");
	const matching = list.filter((l) =>
		[l.action, l.adminUsername, l.targetType, l.details].some((v) =>
			v?.toLowerCase().includes(search.toLowerCase()),
		),
	);
	return (
		<Page title="Audit Logs">
			<div className="toolbar">
				<input
					aria-label="Search logs"
					placeholder="Search logs..."
					value={search}
					onChange={(e) => setSearch(e.target.value)}
				/>
			</div>
			{!matching.length && <Empty />}
			{matching.map((l) => (
				<article key={l.id}>
					<h2>{l.action.replaceAll("_", " ")}</h2>
					<small>
						@{l.adminUsername} · {formatDate(l.createdAt)}
					</small>
					<p>
						{l.targetType} {l.targetId}
					</p>
					{l.details && <p>{l.details}</p>}
				</article>
			))}
		</Page>
	);
}
