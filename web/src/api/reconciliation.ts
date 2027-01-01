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

// run matching algorithm
export async function runMatching(): Promise<number> {
    const response = await fetch("/api/reconciliation/run", {
        method: "POST"
    });

    if (!response.ok)
    {
        throw new Error ("Unable to run matching algorithm.");
    }

    const data = await response.json();

    if (!Number.isInteger(data?.matched) || data.matched < 0) {
        throw new Error ("Invalid matching response.");
    }

    return data.matched;
}