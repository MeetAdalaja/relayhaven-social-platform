import { createFileRoute, Link } from "@tanstack/react-router";
import { Page, ErrorPage } from "../components/ModerationUI";
import { requireAdminAccess } from "../lib/auth-guard";
import { dashboard } from "../server/functions/moderation";
export const Route = createFileRoute("/")({
	beforeLoad: requireAdminAccess,
	loader: () => dashboard(),
	component: Dashboard,
	errorComponent: ErrorPage,
});
function Dashboard() {
	const d = Route.useLoaderData();
	const stats = [
		["Total Users", d.totalUsers],
		["Total Posts", d.totalPosts],
		["Comments", d.totalComments],
		["Pending Reports", d.pendingReports],
		["New users today", d.newUsersToday],
		["New posts today", d.newPostsToday],
		["Banned users", d.bannedUsers],
	];
	return (
		<Page title="Dashboard">
			<div className="moderation-grid">
				{stats.map(([label, value]) => (
					<article key={label} data-testid="stat-card">
						{label}
						<strong>{value}</strong>
					</article>
				))}
			</div>
			<article>
				<h2>Moderation</h2>
				<p>Review user reports and recent administrative actions.</p>
				<Link to="/reports">Reports</Link> · <Link to="/audit">Audit logs</Link>
			</article>
		</Page>
	);
}
