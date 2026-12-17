import { parse } from "csv-parse/sync";
import express from "express";
import { createHash } from "node:crypto";
import { pool } from "./db.ts";

const router = express.Router();

function isValidPurchaseDate(value: string): boolean {
    // check if text has the right shape
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    // return the date if it exists
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

// convert dollars to cents
function parseAmountCents(value: string): bigint | null {
    const parts = /^([+-]?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);
    if (!parts) return null;

    const [, sign, dollars, fraction = ""] = parts;
    const wholeDollars = dollars.replace(/^0+/, "") || "0";
    if (wholeDollars.length > 17) return null;

    const cents = BigInt(wholeDollars) * 100n + BigInt(fraction.padEnd(2, "0"));
    const signedCents = sign === "-" ? -cents : cents;

    const min = -(2n ** 63n);
    const max = 2n ** 63n - 1n;
    if (signedCents < min || signedCents > max) return null;

    return signedCents;
}

router.post(
    "/accounts/:accountId/statements",
    express.raw({ type: "text/csv" }),
    async (req, res, next) => {
        if (!req.is("text/csv")) {
            res.status(415).json({ error: "Send the statement as text/csv." });
            return;
        }

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            res.status(400).json({ error: "The CSV is empty." });
            return;
        }

        const csvBytes = req.body;
        const csvText = csvBytes.toString("utf8");

        if (csvText.trim() === "") {
            res.status(400).json({ error: "The CSV is empty." });
            return;
        }

        let rows: string[][];

        try {
            rows = parse(csvText, {
                bom: true,
                trim: true,
                skip_empty_lines: true
            });
        } catch {
            res.status(400).json({ error: "Check the CSV for missing fields or unclosed quotes." });
            return;
        }

        const [header, ...purchases] = rows;
        const standardHeader = ["posted_on", "description", "amount"];
        const appleHeader = [
            "Transaction Date",
            "Clearing Date",
            "Description",
            "Merchant",
            "Category",
            "Type",
            "Amount (USD)",
            "Purchased By"
        ];

        function matchesHeader(expected: string[]): boolean {
            return header?.length === expected.length && expected.every((name, index) => header[index] === name);
        }

        const isAppleCard = matchesHeader(appleHeader);

        if (!isAppleCard && !matchesHeader(standardHeader)) {
            res.status(400).json({
                error: "Expected a standard statement CSV or an Apple Card transaction export."
            });
            return;
        }

        if (purchases.length === 0) {
            res.status(400).json({ error: "The statement has a header but no purchases." });
            return;
        }

        const transactions: {
            posted_on: string;
            description: string;
            amount_cents: string;
        }[] = [];

        for (const [index, purchase] of purchases.entries()) {
            const record = index + 2; // CSV record number (header is row 1)
            let [postedOn, rawDescription, rawAmount] = purchase;
            let transactionTypes = ["Purchase", "Credit", "Debit", "Payment"];

            if (isAppleCard) {
                const [, clearingDate, appleDescription, merchant, , type, amount] = purchase;

                if (!transactionTypes.includes(type.trim())) {
                    res.status(400).json({
                        record,
                        field: "Type",
                        error: `Apple Card transaction type "${type}" is not supported yet.`
                    });
                    return;
                }

                const dateParts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(clearingDate.trim());

                if (!dateParts) {
                    res.status(400).json({
                        record,
                        field: "Clearing Date",
                        error: "Expected an Apple Card clearing date in MM/DD/YYYY format."
                    });
                    return;
                }

                const [, month, day, year] = dateParts;
                postedOn = `${year}-${month}-${day}`;
                rawDescription = merchant.trim() || appleDescription.trim();
                rawAmount = amount;
            }

            const description = rawDescription.trim();

            console.log("postedOn received:", JSON.stringify(postedOn));
            if (!isValidPurchaseDate(postedOn)) {
                res.status(400).json({
                    record,
                    field: "posted_on",
                    error: "Enter a real date in YYYY-MM-DD format."
                });
                return;
            }

            if (!description) {
                res.status(400).json({
                    record,
                    field: "description",
                    error: "Enter a vendor description."
                });
                return;
            }

            const amountCents = parseAmountCents(rawAmount.trim());

            if (amountCents === null) {
                res.status(400).json({
                    record,
                    field: "amount",
                    error: "Enter a USD amount within range with up to two decimal places."
                });
                return;
            }

            transactions.push({
                posted_on: postedOn,
                description,
                amount_cents: amountCents.toString()
            });
        }

        const accountId = Number(req.params.accountId);

        if (!/^[1-9]\d*$/.test(req.params.accountId) || accountId > 2147483647) {
            res.status(400).json({ error: "Invalid card account ID." });
            return;
        }

        const fileHash = createHash("sha256").update(csvBytes).digest("hex");
        const filename = req.get("X-Filename")?.trim() || "statement.csv";

        try {
            const client = await pool.connect();

            try {
                await client.query("BEGIN");

                const account = await client.query(
                    "SELECT id FROM card_account WHERE id = $1 FOR KEY SHARE",
                    [accountId]
                );

                if (account.rowCount === 0) {
                    await client.query("ROLLBACK");
                    res.status(404).json({ error: "Card account does not exist." });
                    return;
                }

                const batch = await client.query(
                    `INSERT INTO import_batch (kind, card_account_id, filename, file_sha256)
                    VALUES ('statement', $1, $2, $3)
                    ON CONFLICT (card_account_id, file_sha256) WHERE kind = 'statement'
                    DO NOTHING
                    RETURNING id`,
                    [accountId, filename, fileHash]
                );

                if (batch.rowCount === 0) {
                    await client.query("ROLLBACK");
                    res.status(409).json({ error: "This statement was already imported for  this card." });
                    return;
                }

                const batchId = batch.rows[0].id;

                for (const purchase of transactions) {
                    await client.query(
                        `INSERT INTO card_transaction
                            (batch_id, posted_on, description, vendor_key, amount_cents, default_category_id)
                        VALUES (
                            $1, $2, $3, lower(trim($3)), $4,
                            (SELECT category_id FROM vendor_category_rule WHERE vendor_key = lower(trim($3)))
                        )`,
                        [batchId, purchase.posted_on, purchase.description, purchase.amount_cents]
                    );
                }

                await client.query("COMMIT");
                res.status(201).json({ batchId, accountId, imported: transactions.length });
            } catch (error) {
                await client.query("ROLLBACK")
                throw error;
            } finally {
                client.release();
            }
        } catch (error) {
            next(error);
        }
    }
);

export default router;