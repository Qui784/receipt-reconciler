# Technology Stack
Realtor Reconciler helps a Realtor reconcile receipts against statements from multiple USD card accounts. The core workflow takes the Realtor from a statement import to both lists of unmatched items in one click. The project's success measure is the time it takes the Realtor to reconcile one real month compared with doing the same work by hand.

## Frontend
**React, Vite, and shadcn/ui**
React manages the account selector, import forms, receipt entry, review lists, and totals. Vite runs the development server and builds the frontend. shadcn/ui supplies the form, table, and dialog components.

React sends CSV files or manual entries to Express over HTTP. It displays validation errors, import counts, and report data returned by the API.

## Backend Language / Framework
**Node.js + Express + TypeScript**
Node.js runs the backend. Express handles HTTP requests. TypeScript is used for validation, import processing, matching, and reporting.

Route handlers pass validated input to the relevant service. The matcher runs inside the backend after either kind of data arrives. Express returns results after the database commits.

## Database
**PostgreSQL**
Stores the ERD's Realtor, card accounts, import batches, transactions, receipts, matches, categories, and vendor rules.

The backend reads candidates and writes reconciliation decisions here. Foreign keys preserve relationships. Two partial unique indexes allow only one active match per receipt and per charge while retaining closed matches.

## Database Migrations
**Proposed approach: versioned SQL migrations applied with node-pg-migrate.**
Commit schema changes alongside the backend code. Apply pending migrations before starting the backend version that depends on them. Migrations create tables, foreign keys, and indexes, including the two indexes on open matches.

## Redis
**deferred to milestone M4**
A possible cache for repeatedly requested category totals if the real-month trial reveals a reporting bottleneck.

Express would check a cache key scoped to the Realtor, selected accounts, and reporting period. On a miss or Redis outage, it would query PostgreSQL. Changes to charges, receipts, or active matches would invalidate affected totals after commit. The core workflow runs with Redis disabled.

# How a month gets reconciled
1. **Import a card statement**: The Realtor chooses a card account and uploads its CSV. Express validates every row, normalizes dates and vendor descriptions, and converts decimal amounts directly to signed integer cents. PostgreSQL stores cents as `BIGINT`. A missing column or invalid amount produces a field or row error before any rows are saved. The backend hashes the original file bytes and saves the statement batch and charges together. A unique index on account and file hash prevents importing the same statement twice for that card, even under a new filename.
2. **Add receipts**: A manual entry and a receipt CSV use the same validation and matching logic. A manual receipt has no batch. A receipt CSV creates one batch and can contain purchases from several cards. Its file hash detects repeat uploads. The card on each receipt is optional.
3. **Attempt a match**: After accepting charges or receipts, the backend compares unmatched records for the Realtor using exact cents, vendor, and date. A known card narrows the search to that account. With an unknown card, equally plausible charges on different accounts stay open for review. The backend records each automatic pairing in `MATCH` with its confidence, source, and timestamp. For the core workflow, the backend commits the input records and resulting matches together before returning counts to React.
4. **Review both sides in one click**: The import result shows imported, matched, and unmatched counts and a **Review unmatched** action. One click opens both lists: charges without an active receipt match and receipts without an active charge match. Express retrieves each list from PostgreSQL using the absence of a match whose `ended_at` is null. An old, closed match therefore cannot hide an item that needs review again.
5. **View category totals**: React sends the selected card accounts and reporting period to Express. PostgreSQL sums each posted charge once, including unmatched charges and signed refunds. For each charge, the active receipt's category takes precedence, followed by the charge's default category, then **Uncategorized**. A receipt by itself contributes no additional spending.

# Stretch Use Cases
| Feature | Interaction with the core workflow |
| --- | --- |
| Override a match | React submits the chosen receipt and charge. Express checks account compatibility, closes displaced matches, and inserts the manual pairing in one PostgreSQL transaction. React refreshes the review lists and totals after success. |
| Create a vendor rule | The Realtor chooses a vendor and category. Express normalizes the vendor and saves its category in VENDOR_CATEGORY_RULE. Later statement imports copy that category onto matching charges as their default. |
| Export a summary | Express reuses the review and totals queries with the selected accounts and period. React downloads the resulting summary so the export agrees with the screen. |

OCR could supply draft receipt fields for the Realtor to confirm. A bank connector could supply transactions for a selected account through the same validation and matching logic, with source transaction IDs for deduplication. AI tax advice is deferred and has no role in pairing records or calculating totals.

# Acceptance Check
Use one real month of statements from the Realtor's cards and the corresponding receipts. Record the time from the first import to the completed review and compare it with the manual baseline for the same records. From the import result, verify that one click reveals both a charge missing its receipt and a receipt missing its charge.