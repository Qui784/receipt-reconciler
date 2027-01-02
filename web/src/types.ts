export type CardAccount = {
  id: number;
  label: string;
};

export type StatementImportResult = {
  batchId: number;
  accountId: number;
  imported: number; // number of transactions imported in the statement
  matched: number;
};

export type NewReceipt = {
  vendor: string;
  issued_on: string;
  amount: string;
  card_account_id: number | null;
  category_id: number | null;
};

export type SavedReceipt = {
  id: number;
  vendor: string;
  issued_on: string;
  amount_cents: string;
  card_account_id: number | null;
  category_id: number | null;
  matched: boolean;
};

export type ReconciliationStatus =
  | "matched"
  | "missing_receipt"
  | "unmatched_receipt"
  | "needs_review"
  | "possible_match";

export type ReconciliationRecord = {
  transaction_id: number | null;
  receipt_id: number | null;
  description: string | null;
  vendor: string | null;
  posted_on: string | null;
  issued_on: string | null;
  amount_cents: string;
  card: string | null;
  category: string;
  status: ReconciliationStatus;
};

export type Category = {
  id: number;
  name: string;
};

export type Screen = | 'dashboard' | 'import' | 'receipts' | 'reconciliation';
