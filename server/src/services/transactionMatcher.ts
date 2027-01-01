/* Executes matching logic and organizes results */
import { readFile } from "node:fs/promises";
import type { PoolClient } from "pg";

// load SQL query
const matchCandidatesSQL = await readFile(
    new URL("../../db/queries/match-candidates.sql", import.meta.url),
    "utf8"
);

// define the candidate type
export type MatchCandidate = {
    receipt_id: number;
    transaction_id: number;
    batch_id: number;
    vendor: string;
    amount_cents: string;
    issued_on: Date;
    posted_on: Date;
    card_account_id: number;
    charges_for_receipt: string;
    receipts_for_charge: string;
    can_pair: boolean;
};

// define the result type
export type MatchPreview = {
    eligibleMatches: MatchCandidate[];
    ambiguousPairs: MatchCandidate[];
    eligibleCount: number;
    ambiguousReceiptCount: number;
    ambiguousTransactionCount: number;
};

export async function findMatchCandidates(
    client: PoolClient
): Promise<MatchCandidate[]> {
    const result = await client.query<MatchCandidate>(
        matchCandidatesSQL
    );

    return result.rows;
}

export function buildMatchPreview(
    candidates: MatchCandidate[]
): MatchPreview {
    const eligibleMatches = candidates.filter(
        (candidate) => candidate.can_pair
    );

    const ambiguousPairs = candidates.filter(
        (candidate) => !candidate.can_pair
    );

    // count unique receipts
    const ambiguousReceiptIds = new Set(
        ambiguousPairs.map(
            (candidate) => candidate.receipt_id
        )
    );

    // count unique transactions
    const ambiguousTransactionIds = new Set(
        ambiguousPairs.map(
            (candidate) => candidate.transaction_id
        )
    );

    // return the preview
    return {
        eligibleMatches,
        ambiguousPairs,
        eligibleCount: eligibleMatches.length,
        ambiguousReceiptCount: ambiguousReceiptIds.size,
        ambiguousTransactionCount: ambiguousTransactionIds.size
    }
}

export async function previewMatches(
    client: PoolClient
): Promise<MatchPreview> {
    const candidates = await findMatchCandidates(client);

    return buildMatchPreview(candidates);
}

// define matching scope
type MatchScope =
    | { batchId: number }
    | {receiptId: number }
    | { all: true };

// save matches
export async function saveMatches(
    client: PoolClient,
    scope: MatchScope
) {
    // prevent simultaneous matching operations
    await client.query(
        "SELECT pg_advisory_xact_lock(71002)" // change to realtor-specific lock after auth
    );

    // eligible matches
    const { eligibleMatches } = await previewMatches(client);

    let matched = 0;

    // iterate through eligible matches
    for (const pair of eligibleMatches) {
        const inScope = 
            ("all" in scope && scope.all) ||
            ("batchId" in scope && pair.batch_id === scope.batchId) ||
            ("receiptId" in scope && pair.receipt_id === scope.receiptId);
        
        if (!inScope) continue;

        // insert the matching record
        const result = await client.query(
            `INSERT INTO receipt_match
                (
                    receipt_id,
                    transaction_id,
                    source,
                    confidence_pct
                )
            VALUES ($1, $2, 'algorithm', $3)
            ON CONFLICT DO NOTHING`,
            [
                pair.receipt_id,
                pair.transaction_id,
                95
            ]
        );

        matched += result.rowCount ?? 0;
    }

    return matched;
}