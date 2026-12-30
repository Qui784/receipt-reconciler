-- Select receipt_reconciler_dev, then execute the whole DO statement.
DO $schema$
BEGIN
  IF current_database() <> 'receipt_reconciler_dev' THEN
    RAISE EXCEPTION 'Select receipt_reconciler_dev before running this script.';
  END IF;
  PERFORM set_config('search_path', 'public', true);

CREATE TABLE realtor (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE card_account (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  realtor_id integer NOT NULL REFERENCES realtor,
  label text NOT NULL,
  UNIQUE (realtor_id, label)
);
CREATE TABLE category (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);
CREATE TABLE vendor_category_rule (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vendor_key text NOT NULL UNIQUE,
  category_id integer NOT NULL REFERENCES category
);
CREATE TABLE import_batch (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('statement', 'receipts')),
  card_account_id integer REFERENCES card_account,
  filename text NOT NULL,
  file_sha256 text NOT NULL CHECK (file_sha256 ~ '^[0-9a-f]{64}$'),
  imported_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind = 'statement') = (card_account_id IS NOT NULL)),
  UNIQUE (id, kind)
);
CREATE UNIQUE INDEX one_statement_file_per_card ON import_batch(card_account_id, file_sha256)
  WHERE kind = 'statement';
CREATE UNIQUE INDEX one_receipt_file ON import_batch(file_sha256) WHERE kind = 'receipts';

CREATE TABLE card_transaction (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  batch_id integer NOT NULL,
  batch_kind text GENERATED ALWAYS AS ('statement'::text) STORED,
  FOREIGN KEY (batch_id, batch_kind) REFERENCES import_batch(id, kind),
  default_category_id integer REFERENCES category,
  posted_on date NOT NULL,
  amount_cents bigint NOT NULL,
  description text NOT NULL,
  vendor_key text NOT NULL
);
CREATE TABLE receipt (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  batch_id integer,
  batch_kind text GENERATED ALWAYS AS ('receipts'::text) STORED,
  FOREIGN KEY (batch_id, batch_kind) REFERENCES import_batch(id, kind),
  card_account_id integer REFERENCES card_account,
  category_id integer REFERENCES category,
  issued_on date NOT NULL,
  amount_cents bigint NOT NULL,
  vendor text NOT NULL
);
CREATE TABLE receipt_match (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  receipt_id integer NOT NULL REFERENCES receipt,
  transaction_id integer NOT NULL REFERENCES card_transaction,
  source text NOT NULL CHECK (source IN ('algorithm', 'manual')),
  confidence_pct integer,
  matched_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  CHECK ((source = 'manual' AND confidence_pct IS NULL) OR
         (source = 'algorithm' AND confidence_pct IS NOT NULL AND confidence_pct BETWEEN 0 AND 100)),
  CHECK (ended_at IS NULL OR ended_at >= matched_at)
);
CREATE UNIQUE INDEX one_active_match_per_receipt ON receipt_match(receipt_id) WHERE ended_at IS NULL;
CREATE UNIQUE INDEX one_active_match_per_charge ON receipt_match(transaction_id) WHERE ended_at IS NULL;
END;
$schema$;
