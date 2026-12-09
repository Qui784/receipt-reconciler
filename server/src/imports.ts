import { parse } from "csv-parse/sync";
import express from "express";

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
    express.text({ type: "text/csv" }),
    (req, res) => {
        if (!req.is("text/csv")) {
            res.status(415).json({ error: "Send the statement as text/csv." });
            return;
        }

        if (typeof req.body !== "string" || req.body.trim() === "") {
            res.status(400).json({ error: "The CSV is empty." });
            return;
        }

        let rows: string[][];

        try {
            rows = parse(req.body, {
                bom: true,
                trim: true,
                skip_empty_lines: true
            });
        } catch {
            res.status(400).json({ error: "Check the CSV for missing fields or unclosed quotes." });
            return;
        }

        const [header, ...purchases] = rows;
        const expectedHeader = ["posted_on", "description", "amount"];

        if (
            !header ||
            header.length !== expectedHeader.length ||
            !expectedHeader.every((name, index) => header[index] === name)
        ) {
            res.status(400).json({ error: "Expected CSV header: posted_on,description,amount" });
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
            const [postedOn, rawDescription, rawAmount] = purchase;
            const record = index + 2; // CSV record number (header is row 1)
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

        res.json({
            accountId: req.params.accountId,
            parsedCount: transactions.length,
            transactions
        });
    }
);

export default router;