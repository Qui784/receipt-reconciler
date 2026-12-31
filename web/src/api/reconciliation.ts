/* Retrieve records from Express */
import type { ReconciliationRecord } from "../types";

// fetch definition
export async function getReconciliation(
    signal?: AbortSignal
): Promise<ReconciliationRecord[]> {
    const response = await fetch("/api/reconciliation", {
        signal
    });

    if(!response.ok) {
        throw new Error(
            "Unable to retrieve reconciliation records."
        );
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error("Invalid reconciliation response.");
    }

    return data;
}