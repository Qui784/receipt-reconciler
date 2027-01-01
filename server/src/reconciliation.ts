/* Expose the reconciliation API */
import express from "express";
import { pool } from "./db.ts"
import { getReconciliation } from "./services/reconciliation";
import { saveMatches } from "./services/transactionMatcher.ts";

// initialize router
const router = express.Router();

router.get("/", async (_req, res, next) => {
    try {
        const client = await pool.connect();

        try {
            await client.query(
                "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY"
            );

            const records = await getReconciliation(client);

            await client.query("COMMIT");

            res.status(200).json(records);
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        next(error);
    }
});

router.post("/run", async (_req, res, next) => {
    try {
        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const matched = await saveMatches(client, {
                all: true
            });

            await client.query("COMMIT");

            res.status(200).json({
                matched
            });
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        next(error);
    }
});

export default router;