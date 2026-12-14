import { useEffect, useState } from 'react';
import type { CardAccount } from '../../types';

export default function ImportStatementScreen() {
    const [accounts, setAccounts] = useState<CardAccount[]>([]);
    const [accountId, setAccountId] = useState<number | null>(null);
    const [file, setFile] = useState<File | null>(null);

    useEffect(() => {
    async function fetchAccounts() {
        const response = await fetch('/api/accounts');

        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

        const data: CardAccount[] = await response.json();
        setAccounts(data);
    }

    fetchAccounts().catch((error) => {
        console.error("Could not load card accounts", error);
    });
    }, []);

    function handleImport() {
        if (accountId === null || file === null) {
            return;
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

        <label>
            Card account
            <select 
                value={accountId ?? ''}
                onChange={(event) => {
                    const selected = event.currentTarget.value;
                    setAccountId(selected === '' ? null : Number(selected));
                }}
            >
                <option value="">Choose a card</option>
                {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                        {account.label}
                    </option>
                ))}
            </select>
        </label>

        {/* TESTING */}
        <p>Selected account ID: {accountId ?? 'None'}</p>

        <label>
            Statement CSV
            <input
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => {
                    const selectedFile = event.currentTarget.files?.[0] ?? null;
                    setFile(selectedFile);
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
            disabled={accountId === null || file === null}
            onClick={handleImport}
        >
            Import Statement
        </button>
    </main>
    );
}