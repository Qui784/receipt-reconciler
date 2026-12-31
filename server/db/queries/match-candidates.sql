-- Identify potential receipt and transaction pairs.
-- Require equal amounts, normalized vendors, compatible card accounts and a 0-3 day posting window.
-- Only mutually unique candidates are eligible for automatic matching.
-- This query does not modify the database.

WITH candidates AS (
    SELECT
        r.id AS receipt_id,
        t.id AS transaction_id,
        t.batch_id,
        r.vendor,
        r.amount_cents,
        r.issued_on,
        t.posted_on,
        b.card_account_id,

        COUNT(*) OVER (
            PARTITION BY r.id
        ) AS charges_for_receipt,

        COUNT(*) OVER (
            PARTITION BY t.id
        ) AS receipts_for_charge

    FROM receipt r

    JOIN card_transaction t
        ON t.amount_cents = r.amount_cents
        AND t.vendor_key = lower(trim(r.vendor))
        AND t.posted_on BETWEEN r.issued_on
            AND r.issued_on + 3

    JOIN import_batch b
        ON b.id = t.batch_id

    WHERE (
        r.card_account_id IS NULL
        OR r.card_account_id = b.card_account_id
    )

    AND NOT EXISTS (
        SELECT 1
        FROM receipt_match m
        WHERE m.receipt_id = r.id
          AND m.ended_at IS NULL
    )

    AND NOT EXISTS (
        SELECT 1
        FROM receipt_match m
        WHERE m.transaction_id = t.id
          AND m.ended_at IS NULL
    )
)

SELECT
    *,
    charges_for_receipt = 1
    AND receipts_for_charge = 1 AS can_pair

FROM candidates

ORDER BY receipt_id, transaction_id;