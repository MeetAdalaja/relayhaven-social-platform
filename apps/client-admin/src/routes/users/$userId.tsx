import { createFileRoute, Link } from "@tanstack/react-router";
import { Page, ErrorPage, Action, formatDate } from "../../components/ModerationUI";
import { requireAdminAccess } from "../../lib/auth-guard";
import { userDetail } from "../../server/functions/moderation";
import { useAdminUser } from "../__root";
export const Route = createFileRoute("/users/$userId")({
	beforeLoad: requireAdminAccess,
	loader: ({ params }) => userDetail({ data: params.userId }),
	component: User,
	errorComponent: ErrorPage,
});
function User() {
	const u = Route.useLoaderData();
	const admin = useAdminUser();
	return (
		<Page title={u.displayName}>
			<p>
				<Link to="/users">Back to users</Link>
			</p>
			<article>
				<h2>@{u.username}</h2>
				<p>
					{u.email} · {u.role} · {u.bannedAt ? "Banned" : "Active"}
				</p>
				<p>
					Joined {formatDate(u.createdAt)} · {u.postCount} posts · {u.commentCount} comments
				</p>
				<p>{u.bio}</p>
				{u.bannedReason && <p>Ban reason: {u.bannedReason}</p>}
				{u.role !== "admin" && (
					<>
						{u.bannedAt ? (
							<Action id={u.id} action="unban">
								Unban user
							</Action>
						) : (
							<Action id={u.id} action="ban" danger>
								Ban user
							</Action>
						)}
						<Action id={u.id} action="delete-user" danger>
							Delete user
						</Action>
					</>
				)}
				{admin?.role === "admin" && admin.id !== u.id && (
					<div>
						<h2>Change role</h2>
						{["user", "moderator", "admin"]
							.filter((r) => r !== u.role)
							.map((r) => (
								<Action key={r} action="role" id={u.id} role={r}>
									Set {r}
								</Action>
							))}
					</div>
				)}
			</article>
		</Page>
	);
}
