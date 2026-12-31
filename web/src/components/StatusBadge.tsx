/* Reusable status labels */
import type { ReconciliationStatus } from "../types";

// define component props
type StatusBadgeProps = {
    status: ReconciliationStatus;
};

// status configuration object
const statusStyles: Record<
    ReconciliationStatus,
    {
        label: string;
        background: string;
        color: string;
    }
> = {
    matched: {
        label: "Matched",
        background: "#DCFCE7",
        color: "#166543"
    },
    
    missing_receipt: {
        label: "Missing receipt",
        background:"#FEF3C7",
        color: "#92400E"
    },

    unmatched_receipt: {
        label: "Unmatched receipt",
        background: "#FEE2E2",
        color: "#991B1B"
    },

    needs_review: {
        label: "Needs review",
        background: "#F3E8FF",
        color: "#6B21A8"
    },

    possible_match: {
        label: "Possible match",
        background: "#D8EAFE",
        color: "#1E40AF"
    }
};

// render the badge
export default function StatusBadge({
    status
}: StatusBadgeProps) {
    const config = statusStyles[status];

    return (
        <span
            style={{
                backgroundColor: config.background,
                color: config.color,
                padding: "5px 10px",
                borderRadius: "12px",
                fontSize: "13px",
                fontWeight: 600,
                whiteSpace: "nowrap"
            }}
        >
            {config.label}
        </span>
    );
}