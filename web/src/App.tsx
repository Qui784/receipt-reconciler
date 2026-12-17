/* Controls Navigation */
import { useState } from "react";

import ImportStatementScreen from "./screens/import/ImportStatementScreen";
import AddReceiptScreen from "./screens/receipts/AddReceiptScreen";

import "./App.css";

type Screen = 'import' | 'receipts';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('import');
  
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
      </nav>

      {currentScreen === 'import' && (
        <ImportStatementScreen />
      )}

      {currentScreen === 'receipts' && (
        <AddReceiptScreen />
      )}
    </>
  );
}