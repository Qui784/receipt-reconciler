/* Dashboard layout and interactions */
import { useEffect, useState } from "react";
import { getReconciliation } from "../../api/reconciliation";

import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";

import { formatCurrency, formatDate } from "../../utils/formatters";

import { calculateDashboardStats } from "../../utils/dashboardStats";

import type { ReconciliationRecord } from "../../types";

type DashboardScreenProps = {
    onImport: () => void;
    onAddReceipt: () => void;
    onReview: () => void;
};

export default function DashboardScreen({
    onImport,
    onAddReceipt,
    onReview
}: DashboardScreenProps) {
    const [records, setRecords] = useState<ReconciliationRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        async function loadDashboard() {
            try {
                const data = await getReconciliation(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setRecords(data);
                }
            } catch (error) {
                if (controller.signal.aborted) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load dashboard."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadDashboard();

        return () => {
            controller.abort();
        };
    }, []);

    const stats = calculateDashboardStats(records);
    const recentActivity = records.slice(0, 5);

    if (loading) {
        return (
            <main>
                <p role="status">Loading dashboard...</p>
            </main>
        );
    }

    if (error) {
        return (
            <main>
                <p role="alert">{error}</p>
            </main>
        );
    }

    return (
        <main className="dashboard">

            <header className="dashboard-header">
                <div>
                    <h1>Dashboard</h1>

                    <p>
                        An overview of your transactions and receipt activity.
                    </p>
                </div>

                <div className="dashboard-actions">
                    <button
                        type="button"
                        onClick={onImport}
                    >
                        Import Statement
                    </button>

                    <button
                        type="button"
                        onClick={onAddReceipt}
                    >
                        Add Receipt
                    </button>
                </div>
            </header>

            <section className="stats-grid">
                <StatCard
                    title="Net Statement Activity"
                    value={formatCurrency(
                        stats.netAmountCents.toString()
                    )}
                    description="All imported transactions"
                />

                <StatCard 
                    title="Matched"
                    value={stats.matchedTransactions}
                    description="Reconciled transactions"
                />

                <StatCard 
                    title="Unmatched Receipts"
                    value={stats.unmatchedReceipts}
                    description="Awaiting reconciliation"
                />
            </section>

            <section className="dashboard-panel">
                <h2>Reconciliation Progress</h2>

                <p>{stats.reconciliationRate.toFixed(2)}%</p>

                <progress
                    aria-label="Reconciliation proress"
                    value={stats.reconciliationRate}
                    max={100}
                />

                <p>
                    {stats.matchedTransactions} of{" "}
                    {stats.totalTransactions} transactions reconciled
                </p>

                <p>
                    {stats.unmatchedTransactions} transactions
                    still require reconciliation.
                </p>

                <button
                    type="button"
                    onClick={onReview}
                >
                    Review Transactions
                </button>
            </section>

            <section className="dashboard-panel">
                <h2>Activity by Category</h2>

                {stats.categoryTotals.length === 0 ? (
                    <p>Import a statement to see category totals.</p>
                ): (
                    <table>
                        <thead>
                            <tr>
                                <th>Category</th>
                                <th>Amount</th>
                            </tr>
                        </thead>

                        <tbody>
                            {stats.categoryTotals.map((item) => (
                                <tr key={item.category}>
                                    <td>{item.category}</td>

                                    <td>
                                        {formatCurrency(item.amountCents.toString())}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>

            <section className="dashboard-panel">
                <h2>Recent Activity</h2>

                {recentActivity.length === 0 ? (
                    <p>No recent activity.</p>    
                ): (
                    <div style={{ overflowX: "auto" }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Vendor</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentActivity.map((record) => (
                                    <tr
                                        key={
                                            record.transaction_id !== null
                                                ? `transaction-${record.transaction_id}`
                                                : `receipt-${record.receipt_id}`
                                        }
                                    >
                                        <td>
                                            {formatDate(record.posted_on ?? record.issued_on)}
                                        </td>
                                        
                                        <td>
                                            {record.vendor ?? record.description ?? "Unknown"}
                                        </td>

                                        <td>
                                            {formatCurrency(record.amount_cents)}
                                        </td>

                                        <td>
                                            <StatusBadge status={record.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <button
                    type="button"
                    onClick={onReview}
                >
                    View All Activity
                </button>
            </section>
        </main>
    );
}