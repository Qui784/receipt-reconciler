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
};

export type SavedReceipt = {
  id: number;
  vendor: string;
  issued_on: string;
  amount_cents: string;
  card_account_id: number | null;
  matched: boolean;
};