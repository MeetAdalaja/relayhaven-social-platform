import { useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { moderate } from "../server/functions/moderation";

export function Page({ title, children }: { title: string; children: ReactNode }) {
	return (
		<main className="moderation-page">
			<h1>{title}</h1>
			{children}
		</main>
	);
}
export function Empty({ children = "No results found." }: { children?: ReactNode }) {
	return <p className="moderation-empty">{children}</p>;
}
export function ErrorPage({ error }: { error: unknown }) {
	const router = useRouter();
	return (
		<Page title="Unable to load data">
			<p role="alert">{error instanceof Error ? error.message : "Something went wrong."}</p>
			<button type="button" onClick={() => router.invalidate()}>
				Try again
			</button>
		</Page>
	);
}
export function Action({
	action,
	id,
	children,
	role,
	danger = false,
}: {
	action: string;
	id: string;
	children: ReactNode;
	role?: string;
	danger?: boolean;
}) {
	const router = useRouter();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	return (
		<span className="moderation-action">
			<button
				type="button"
				disabled={busy}
				className={danger ? "danger" : ""}
				onClick={async () => {
					if (danger && !window.confirm("Confirm this moderation action?")) return;
					const reason = danger ? window.prompt("Reason for this action") : undefined;
					if (danger && !reason?.trim()) return;
					setBusy(true);
					setError("");
					try {
						await moderate({ data: { action, id, role, reason: reason ?? undefined } });
						await router.invalidate();
					} catch (e) {
						setError(e instanceof Error ? e.message : "Action failed");
					} finally {
						setBusy(false);
					}
				}}
			>
				{busy ? "Working…" : children}
			</button>
			{error && <small role="alert">{error}</small>}
		</span>
	);
}
export function formatDate(value: string) {
	return new Date(value).toLocaleDateString();
}
