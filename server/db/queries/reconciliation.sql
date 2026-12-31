/* Retrieve receipts, charges and active matches */

-- retrieve active matches
WITH active AS (
    SELECT
        receipt_id,
        transaction_id
    FROM receipt_match
    WHERE ended_at IS NULL
)


-- select fields to display
SELECT 
    t.id AS transaction_id,
    r.id AS receipt_id,
    t.description,
    r.vendor,
    t.posted_on::text AS posted_on,
    r.issued_on::text AS issued_on,
    
    COALESCE(
        t.amount_cents,
        r.amount_cents
    )::text AS amount_cents,
    
    a.label AS card,
    
    COALESCE(
        c.name,
        'Uncategorized'
    ) AS category


-- join transactions and receipts
FROM card_transaction t

FULL JOIN active m
    ON m.transaction_id = t.id

FULL JOIN receipt r
    ON r.id = m.receipt_id


-- retrieve the card account
LEFT JOIN import_batch b
    ON b.id = t.batch_id

LEFT JOIN card_account a
    ON a.id = COALESCE(
        b.card_account_id,
        r.card_account_id
    )


-- retrieve the expense category
LEFT JOIN category c
    ON c.id = COALESCE(
        r.category_id,
        t.default_category_id
    )


-- sort the results (most recent on top)
ORDER BY
    COALESCE(t.posted_on, r.issued_on) DESC,
    t.id,
    r.id;