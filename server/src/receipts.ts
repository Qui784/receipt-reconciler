/* Handle receipt creation and operations */
import express from "express";
import { pool } from "./db.ts";

import { isValidPurchaseDate, parseAmountCents } from "./utils/validation";

// initialize the router
const router = express.Router();

// create endpoint structure
router.post("/", async (req, res, next) => {
    // extract the request body
    const {
        vendor, 
        issued_on, 
        amount, 
        card_account_id = null
    } = req.body ?? {};

    // validate the vendor
    if (typeof vendor !== "string" || vendor.trim() === "") {
        res.status(400).json({
            field: "vendor",
            error: "Vendor is required."
        });
        return;
    }

    // validate the purchase date
    if (typeof issued_on !== "string" || !isValidPurchaseDate(issued_on)) {
        res.status(400).json({
            field: "issued_on",
            error: "Enter a valid purchase date."
        });
        return;
    }

    // validate and convert the amount
    if (typeof amount !== "string") {
        res.status(400).json({
            field: "amount",
            error: "Amount must be provided as a string."
        });
        return;
    }

    const amountCents = parseAmountCents(amount.trim());

    if (amountCents === null) {
        res.status(400).json({
            field: "amount",
            error: "Enter a valid USD amount."
        });
        return;
    }

    // validate the optional card account
    if (
        card_account_id !== null && 
        (
            !Number.isInteger(card_account_id) ||
            card_account_id <= 0 ||
            card_account_id > 2147483647 // maximum number assigned to 32-bit int
        )
    ) {
        res.status(400).json({
            field: "card_account_id",
            error: "Invalid card account ID."
        });
        return;
    }

    // database query to insert receipt into PostgreSQL
    try {
        const result = await pool.query(
            `INSERT INTO receipt (
                vendor,
                issued_on,
                amount_cents,
                card_account_id
            )
            VALUES ($1, $2, $3, $4)
            RETURNING
                id,
                vendor,
                issued_on::text AS issued_on,
                amount_cents,
                card_account_id`,
            [
                vendor.trim(),
                issued_on,
                amountCents.toString(),
                card_account_id
            ]
        );

        res.status(201).json(result.rows[0]);

    } catch (error) {
        if (
            error instanceof Error &&
            "code" in error &&
            error.code === "23503"
        ) {
            res.status(400).json({
                field: "card_account_id",
                error: "The selected card account does not exist."
            });
            return;
        }

        next(error);
    }
});

export default router;