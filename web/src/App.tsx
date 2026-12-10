import { useEffect, useState } from 'react'
import './App.css'

type CardAccount = {
  id: number;
  label: string;
};

function App() {
  const [accounts, setAccounts] = useState<CardAccount[]>([]);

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
    <>
      <p>Accounts loaded: {accounts.length}</p>
      <h1>Import a statement</h1>
      <ul>
          {accounts.map((account) => (
            <li key={account.id}>{account.label}</li>
          ))}
      </ul>
    </>
  )
}

export default App
