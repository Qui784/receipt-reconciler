export type CardAccount = {
  id: number;
  label: string;
};

export type StatementImportResult = {
  batchId: number;
  accountId: number;
  imported: number; // number of transactions imported in the statement
};