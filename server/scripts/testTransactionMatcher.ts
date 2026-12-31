/* test matching logic independently of Express */
import { pool } from "../src/db";
import { previewMatches } from "../src/services/transactionMatcher";

// obtain db connection
const client = await pool.connect();

// execute the preview
try {
    await client.query("BEGIN READ ONLY");

    const preview = await previewMatches(client);

    console.log("\nMATCHING SUMMARY");

    console.table({
        eligibleMatches: preview.eligibleCount,
        ambiguousPairs: preview.ambiguousPairs.length,
        ambiguousReceipts: preview.ambiguousReceiptCount,
        ambiguousTransactions: preview.ambiguousTransactionCount
    });

    // display eligible matches
    console.log("\nELIGIBLE MATCHES");

    console.table(
        preview.eligibleMatches.map((candidate) => ({
            receiptId: candidate.receipt_id,
            transactionId: candidate.transaction_id,
            vendor: candidate.vendor,
            amountCents: candidate.amount_cents,
            cardAccount: candidate.card_account_id
        }))
    );

    // display ambiguous candidates
    console.log("\nAMBIGUOUS MATCHES");

    console.table(
        preview.ambiguousPairs.map((candidate) => ({
            receiptId: candidate.receipt_id,
            transactionId: candidate.transaction_id,
            vendor: candidate.vendor,
            amountCents: candidate.amount_cents,
            cardAccount: candidate.card_account_id,
            possibleCharges: candidate.charges_for_receipt,
            possibleReceipts: candidate.receipts_for_charge
        }))
    );

    await client.query("COMMIT");
} catch (error) {
    await client.query("ROLLBACK");

    console.error("Matching preview failed:", error);

    process.exitCode = 1;
} finally {
    client.release();

    await pool.end();
}