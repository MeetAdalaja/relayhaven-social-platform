import { Flag } from "lucide-react";
import { reportContent } from "../../server/functions/reports";
export function ReportButton({
	targetType,
	targetId,
}: {
	targetType: "post" | "comment" | "user";
	targetId: string;
}) {
	return (
		<button
			type="button"
			title="Report content"
			aria-label="Report content"
			onClick={async () => {
				const reason = window.prompt("Why are you reporting this content?");
				if (!reason?.trim()) return;
				try {
					await reportContent({ data: { targetType, targetId, reason } });
					window.alert("Report submitted for moderation.");
				} catch (error) {
					window.alert(error instanceof Error ? error.message : "Report failed");
				}
			}}
			style={{ background: "transparent", color: "inherit", cursor: "pointer", padding: "0.5rem" }}
		>
			<Flag size={17} />
		</button>
	);
}
