/* Calculate financial and reconciliation statistics */
import type { ReconciliationRecord } from "../types";

// one category's combined transaction amount
export type CategoryTotal = {
    category: string;
    amountCents: bigint;
};

// define dashboard statistics type
export type DashboardStats = {
    totalTransactions: number;
    matchedTransactions: number;
    unmatchedTransactions: number;
    unmatchedReceipts: number;
    reconciliationRate: number;
    netAmountCents: bigint;
    categoryTotals: CategoryTotal[];
};

// calculate transaction statistics
export function calculateDashboardStats(
    records: ReconciliationRecord[]
): DashboardStats {
    // separate card transactions from standalone receipts
    const transactions = records.filter(
        (record) => record.transaction_id !== null
    );

    // count transactions
    const totalTransactions = transactions.length;
    const matchedTransactions = transactions.filter(
        (record) => record.status === "matched"
    ).length;
    const unmatchedTransactions = totalTransactions - matchedTransactions;
    
    // calculate unmatched receipts
    const unmatchedReceipts = records.filter(
        (record) =>
            record.receipt_id !== null &&
            record.transaction_id === null
    ).length;

    // calculate reconciliation percentage
    const reconciliationRate =
        totalTransactions > 0
            ? (matchedTransactions / totalTransactions) * 100
            : 0;
    
    // calculate category totals
    const categoryMap = new Map<string, bigint>();

    let netAmountCents = 0n;

    for (const transaction of transactions) {
        const amount = BigInt(transaction.amount_cents);

        const category = transaction.category;

        netAmountCents += amount;

        const currentTotal = categoryMap.get(category) ?? 0n;

        categoryMap.set(
            category,
            currentTotal + amount
        );
    }
    // convert map into array
    const categoryTotals = Array.from(
        categoryMap,
        ([category, amountCents]) => ({
            category,
            amountCents
        })
    );

    // sort categories by amount
    categoryTotals.sort((a, b) => {
        if (a.amountCents > b.amountCents) return -1;
        if (a.amountCents < b.amountCents) return 1;

        return a.category.localeCompare(b.category);
    });
    
    return {
        totalTransactions,
        matchedTransactions,
        unmatchedTransactions,
        unmatchedReceipts,
        reconciliationRate,
        netAmountCents,
        categoryTotals
    };
}