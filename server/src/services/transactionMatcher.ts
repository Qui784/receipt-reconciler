/* Executes matching logic and organizes results */
import { readFile } from "node:fs/promises";
import type { PoolClient } from "pg";

// load SQL query
const matchCandidatesSQL = await readFile(
    new URL("../../db/queries/match-candidates.sql", import.meta.url),
    "utf8"
);

// define each row's structure
export type MatchCandidate = {
    receipt_id: number;
    transaction_id: number;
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
    const amiguousTransactionIds = new Set(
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
        ambiguousTransactionCount: amiguousTransactionIds.size
    }
}

export async function previewMatches(
    client: PoolClient
): Promise<MatchPreview> {
    const candidates = await findMatchCandidates(client);

    return buildMatchPreview(candidates);
}