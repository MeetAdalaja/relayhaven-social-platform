import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Empty, ErrorPage, formatDate } from "../../components/ModerationUI";
import { requireAdminAccess } from "../../lib/auth-guard";
import { users } from "../../server/functions/moderation";
export const Route = createFileRoute("/users/")({
	beforeLoad: requireAdminAccess,
	loader: () => users(),
	component: Users,
	errorComponent: ErrorPage,
});
function Users() {
	const users = Route.useLoaderData();
	const [search, setSearch] = useState("");
	const [role, setRole] = useState("");
	const matching = users.filter(
		(u) =>
			(!role || u.role === role) &&
			[u.username, u.displayName, u.email].some((v) =>
				v.toLowerCase().includes(search.toLowerCase()),
			),
	);
	return (
		<Page title="Users">
			<div className="toolbar">
				<input
					aria-label="Search users"
					placeholder="Search users..."
					value={search}
					onChange={(e) => setSearch(e.target.value)}
				/>
				<select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
					<option value="">All roles</option>
					<option>user</option>
					<option>moderator</option>
					<option>admin</option>
				</select>
			</div>
			<div className="moderation-panel table-wrap">
				<table>
					<thead>
						<tr>
							<th>Name</th>
							<th>Email</th>
							<th>Role</th>
							<th>Status</th>
							<th>Joined</th>
						</tr>
					</thead>
					<tbody>
						{matching.map((u) => (
							<tr key={u.id}>
								<td>
									<Link to="/users/$userId" params={{ userId: u.id }}>
										{u.displayName}
									</Link>
									<br />
									<small>@{u.username}</small>
								</td>
								<td>{u.email}</td>
								<td>{u.role}</td>
								<td>{u.bannedAt ? "Banned" : "Active"}</td>
								<td>{formatDate(u.createdAt)}</td>
							</tr>
						))}
					</tbody>
				</table>
				{!matching.length && <Empty />}
			</div>
		</Page>
	);
}
