/* Controls Navigation */
import { useEffect, useState } from "react";
import type { CardAccount } from "./types";
import ImportStatementScreen from "./screens/import/ImportStatementScreen";
import AddReceiptScreen from "./screens/receipts/AddReceiptScreen";
import ReconciliationScreen from "./screens/reconciliation/ReconciliationScreen";

import "./App.css";

type Screen = 'import' | 'receipts' | 'reconciliation';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('import');
  const [accounts, setAccounts] = useState<CardAccount[]>([]);
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAccounts() {
      const response = await fetch('/api/accounts');

      if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

      const data: CardAccount[] = await response.json();
      setAccounts(data);
    }

    fetchAccounts().catch(() => {
      setAccountError('Could not load card accounts.');
    });
  }, []);

  return (
    <>
      <nav>
        <button
          type="button"
          onClick={() => setCurrentScreen('import')}
        >
          Import Statement
        </button>

        <button
          type="button"
          onClick={() => setCurrentScreen('receipts')}
        >
          Add Receipt
        </button>

        <button
          type="button"
          onClick={() => setCurrentScreen("reconciliation")}
        >
          Reconciliation
        </button>
      </nav>

      {accountError && <p role="alert">{accountError}</p>}

      {currentScreen === 'import' && (
        <ImportStatementScreen 
          accounts={accounts}
          onReview={() => setCurrentScreen("reconciliation")} 
        />
      )}

      {currentScreen === 'receipts' && (
        <AddReceiptScreen accounts={accounts} />
      )}

      {currentScreen === "reconciliation" && (
        <ReconciliationScreen />
      )}
    </>
  );
}