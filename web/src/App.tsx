/* Controls Navigation */
import { useEffect, useState } from "react";
import ImportStatementScreen from "./screens/import/ImportStatementScreen";
import AddReceiptScreen from "./screens/receipts/AddReceiptScreen";
import ReconciliationScreen from "./screens/reconciliation/ReconciliationScreen";
import DashboardScreen from "./screens/dashboard/DashboardScreen";
import type { CardAccount, Category } from "./types";

import "./App.css";

type Screen = | 'dashboard' | 'import' | 'receipts' | 'reconciliation';

export default function App() {
	const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');
	const [accounts, setAccounts] = useState<CardAccount[]>([]);
	const [accountError, setAccountError] = useState<string | null>(null);
	const [categories, setCategories] = useState<Category[]>([]);
	const [categoryError, setCategoryError] = useState<string | null>(null);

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

	useEffect(() => {
		async function fetchCategories() {
			const response = await fetch("/api/categories");

			if (!response.ok) {
				throw new Error(`HTTP error: ${response.status}`);
			}

			const data: Category[] = await response.json();

			setCategories(data);
		}

		fetchCategories().catch(() => {
			setCategoryError("Could not load expense categories.");
		});

	}, []);

	return (
		<>
			<nav>
				<button
					type="button"
					onClick={() => setCurrentScreen('dashboard')}
				>
					Dashboard
				</button>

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

			{categoryError && <p role="alert">{categoryError}</p>}

			{currentScreen === "dashboard" && (
				<DashboardScreen
					onImport={() => setCurrentScreen("import")}
					onAddReceipt={() => setCurrentScreen("receipts")}
					onReview={() => setCurrentScreen("reconciliation")}
				/>
			)}

			{currentScreen === 'import' && (
				<ImportStatementScreen
					accounts={accounts}
					onReview={() => setCurrentScreen("reconciliation")}
				/>
			)}

			{currentScreen === 'receipts' && (
				<AddReceiptScreen 
					accounts={accounts}
					categories={categories}
				/>
			)}

			{currentScreen === "reconciliation" && (
				<ReconciliationScreen />
			)}
		</>
	);
}