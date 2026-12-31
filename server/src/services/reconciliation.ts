/* Determine reconciliation status */
import { readFile } from "node:fs/promises";
import type { PoolClient } from "pg";
import { previewMatches, type MatchCandidate } from "./transactionMatcher";

// load SQL file
const reconciliationSQL = await readFile(
    new URL(
        "../../db/queries/reconciliation.sql",
        import.meta.url
    ),
    "utf8"
);

// define the status type
export type ReconciliationStatus = 
    | "matched"
    | "missing_receipt"
    | "unmatched_receipt"
    | "needs_review"
    | "possible_match";

// define the database row type
type ReconciliationRow = {
    transaction_id: number | null;
    receipt_id: number | null;
    description: string | null;
    vendor: string | null;
    posted_on: string | null;
    issued_on: string | null;
    amount_cents: string;
    card: string | null;
    category: string;
};

// define the final API record
export type ReconciliationRecord =
    ReconciliationRow & {
        status: ReconciliationStatus;
    }

// determine the status of each record
function getCandidateIds(
    candidates: MatchCandidate[]
) {
    return {
        receiptIds: new Set(
            candidates.map((item) => item.receipt_id)
        ),

        transactionIds: new Set(
            candidates.map((item) => item.transaction_id)
        )
    };
}

// main reconciliation function
export async function getReconciliation(
    client: PoolClient
): Promise<ReconciliationRecord[]> {
    // retrieve reconciliation data
    const result = await client.query<ReconciliationRow>(
        reconciliationSQL
    );

    // retrieve matching preview
    const preview = await previewMatches(client);

    // organize the candidate identifiers
    const ambiguous = getCandidateIds(
        preview.ambiguousPairs
    );

    const eligible = getCandidateIds(
        preview.eligibleMatches
    );

    // assign a status to each record
    return result.rows.map((row): ReconciliationRecord => {
        let status: ReconciliationStatus;

        if (
            row.transaction_id !== null &&
            row.receipt_id !== null
        ) {
            status = "matched";
        }

        else if (
            (
                row.receipt_id !== null &&
                ambiguous.receiptIds.has(row.receipt_id)
            ) ||
            (
                row.transaction_id !== null &&
                ambiguous.transactionIds.has(row.transaction_id)
            )
        ) {
            status = "needs_review";
        }

        else if (
            (
                row.receipt_id !== null &&
                eligible.receiptIds.has(row.receipt_id)
            ) ||
            (
                row.transaction_id !== null &&
                eligible.transactionIds.has(row.transaction_id)
            ) 
        ) {
            status = "possible_match";
        }

        else if (row.transaction_id !== null) {
            status = "missing_receipt";
        }

        else {
            status = "unmatched_receipt";
        }

        return {
            ...row,
            status
        };
    });
}