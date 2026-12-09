import express from "express";
import { parse } from "csv-parse/sync";

const router = express.Router();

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

        const transactions = purchases.map(([posted_on, description, amount]) => ({
            posted_on,
            description,
            amount
        }));

        res.json({
            accountId: req.params.accountId,
            parsedCount: transactions.length,
            transactions
        });
    }
);

export default router;