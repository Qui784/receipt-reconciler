/* Statment Import Screen */
import { useState } from 'react';
import { importStatement } from '../../api/statements';
import type { CardAccount, StatementImportResult } from '../../types';
import AccountSelect from '../../components/AccountSelect';

type ImportStatementScreenProps = {
    accounts: CardAccount[];
    onReview: () => void;
};

export default function ImportStatementScreen({
    accounts,
    onReview
}: ImportStatementScreenProps) {
    
    // state declarations
    const [accountId, setAccountId] = useState<number | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importResult, setImportResult] = useState<StatementImportResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function handleImport() {
        if (accountId === null || file === null || isImporting) {
            return;
        }

        // state updates
        setIsImporting(true);
        setError(null);
        setImportResult(null);

        // attempt to send the file and receive a result
        try {
            const result = await importStatement(accountId, file);
            setImportResult(result);
        } catch (error) { // handle rejected upload or network error
            if (error instanceof Error) {
                setError(error.message);
            } else {
                setError("An unexpected error occurred.");
            }
        } finally { // reset the loading state
            setIsImporting(false);
        }

        console.log("Selected account:", accountId);
        console.log("Selected file:", file.name);
        console.log("File size:", file.size);
    }

    return (
    <main>
        <h1>Import a statement</h1>

        {/* TESTING */}
        <p>Accounts loaded: {accounts.length}</p>

        <AccountSelect
            accounts={accounts}
            value={accountId}
            onSelect={(id) => {
                setAccountId(id);
                setError(null);
                setImportResult(null);
            }}
            disabled={isImporting}
        />

        {/* TESTING */}
        <p>Selected account ID: {accountId ?? 'None'}</p>

        <label>
            Statement CSV
            <input
                type="file"
                accept=".csv,text/csv"
                disabled={isImporting}
                onChange={(event) => {
                    const selectedFile = event.currentTarget.files?.[0] ?? null;
                    setFile(selectedFile);
                    setError(null);
                    setImportResult(null);
                }}
            />
        </label>

        {/* TESTING */}
        {file && (
            <div>
                <p>File name: {file.name}</p>
                <p>File size: {(file.size / 1024).toFixed(2)} KB</p>
                <p>File type: {file.type || "Unknown"}</p>
            </div>
        )}

        <button
            type="button"
            disabled={accountId === null || file === null || isImporting}
            onClick={handleImport}
        >
            {isImporting ? "Importing..." : "Import Statement"}
        </button>
        {importResult && (
            <div role="status">
                <h3>Statement imported successfully!</h3>
                <p>Transactions imported: {importResult.imported}</p>
                <p>Matched: {importResult.matched}</p>
                <p>
                    Still unmatched:{" "}
                    {importResult.imported - importResult.matched}
                </p>
                <button
                    type="button"
                    onClick={onReview}
                >
                    Review reconciliation
                </button>
                {/* <p>Batch ID: {importResult.batchId}</p> */}
            </div>
        )}
        {error && (
            <div role="alert">
                <h3>Import failed</h3>
                <p>{error}</p>
            </div>
        )}
    </main>
    );
}