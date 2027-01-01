/* Handle receipt creation and operations */
import express from "express";
import { pool } from "./db.ts";
import { isValidPurchaseDate, parseAmountCents } from "./utils/validation";
import { extractReceiptAI } from "./services/receiptAI.ts";
import { saveMatches } from "./services/transactionMatcher.ts";

// initialize the router
const router = express.Router();

const allowedImageTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const parseImage = express.raw({
    type: allowedImageTypes,
    limit: "10mb"
});

// create endpoint structure
router.post("/", async (req, res, next) => {
    // extract the request body
    const {
        vendor, 
        issued_on, 
        amount, 
        card_account_id = null,
        category_id = null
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

    // validate the optional category
    if (
        category_id !== null &&
        (
            !Number.isInteger(category_id) ||
            category_id <= 0 ||
            category_id > 2147483647
        )
    ) {
        res.status(400).json({
            field: "category_id",
            error: "Invalid category ID."
        });

        return;
    }

    // database query to insert receipt into PostgreSQL
    try {
        const client = await pool.connect();
        
        try {
            await client.query("BEGIN");
            const result = await client.query(
                `INSERT INTO receipt (
                    vendor,
                    issued_on,
                    amount_cents,
                    card_account_id,
                    category_id
                )
                VALUES ($1, $2, $3, $4, $5)
                RETURNING
                    id,
                    vendor,
                    issued_on::text AS issued_on,
                    amount_cents,
                    card_account_id,
                    category_id`,
                [
                    vendor.trim(),
                    issued_on,
                    amountCents.toString(),
                    card_account_id,
                    category_id
                ]
            );

            const receipt = result.rows[0];

            const count = await saveMatches(client, {
                receiptId: receipt.id
            });

            await client.query("COMMIT")

            res.status(201).json({
                ...receipt,
                matched: count === 1
            });
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        if (
            error instanceof Error &&
            "code" in error &&
            error.code === "23503" &&
            "constraint" in error
        ) {
            if (error.constraint === "receipt_category_id_fkey") {
                res.status(400).json({
                    field: "category_id",
                    error: "The selected category does not exist."
                });

                return;
            }

            if (error.constraint === "receipt_card_account_id_fkey") {
                res.status(400).json({
                    field: "card_account_id",
                    error: "The selected card account does not exist."
                });
                
                return;
            }
        }

        next(error);
    }
});

// check the file signature
function isSupportedImage(image: Buffer): boolean {
    const isJPEG =
        image[0] === 0xff &&
        image[1] === 0xd8 &&
        image[2] === 0xff;
    
    const isPNG =
        image.subarray(0, 8).equals(
            Buffer.from("89504e470d0a1a0a", "hex")
        );
    
    const isWebP = 
        image.toString("ascii", 0, 4) === "RIFF" &&
        image.toString("ascii", 8, 12) === "WEBP";
    
    return isJPEG || isPNG || isWebP;
}

// extract receipt information using AI
router.post("/extract", parseImage, async (req, res) => {
    // validate content type
    if (!req.is(allowedImageTypes)) {
        res.status(415).json({
            error: "Only JPEG, PNG, and WebP images are supported."
        });

        return;
    }

    // validate request body
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({
            error: "A receipt image is required."
        });

        return;
    }
    
    // store the image
    const image = req.body;

    // validate file signature
    if (!isSupportedImage(image)) {
        res.status(400).json({
            error: "The uploaded file is not a supported image."
        });

        return;
    }
    
    // extract receipt information
    try {
        const receipt = await extractReceiptAI(image);

        res.status(200).json(receipt);
    } catch (error) {
        console.error("AI receipt extraction failed:", error);

        if (
            error instanceof Error &&
            error.name === "TimeoutError"
        ) {
            res.status(504).json({
                error: "Receipt extraction timed out. Please try again."
            });

            return;
        }

        res.status(502).json({
            error: "Unable to extract receipt information. Please try again or enter the receipt manually."
        });
    }
});

const handleImageUploadError: express.ErrorRequestHandler = (error, _req, res, next) => {
    if (error.type === "entity.too.large") {
        res.status(413).json({
            error: "Receipt image must be 10 MB or smaller."
        });

        return;
    }

    next (error);
};

router.use("/extract", handleImageUploadError);

export default router;