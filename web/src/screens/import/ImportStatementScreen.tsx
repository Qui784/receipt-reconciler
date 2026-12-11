import { useEffect, useState } from 'react';
import type { CardAccount } from '../../types';

export default function ImportStatementScreen() {
    const [accounts, setAccounts] = useState<CardAccount[]>([]);
    const [accountId, setAccountId] = useState<number | null>(null);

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

    return (
    <main>
        <h1>Import a statement</h1>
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

        <p>Selected account ID: {accountId ?? 'None'}</p>
    </main>
    );
}