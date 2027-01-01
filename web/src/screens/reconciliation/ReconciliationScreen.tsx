/* Display and filter records */
import { useEffect, useState } from "react";
import { getReconciliation, runMatching } from "../../api/reconciliation";
import StatusBadge from "../../components/StatusBadge";
import type { ReconciliationRecord, ReconciliationStatus } from "../../types";
import { formatCurrency, formatDate } from "../../utils/formatters";

// define the filter type
type StatusFilter = 
    | "all"
    | "open"
    | ReconciliationStatus;

export default function ReconciliationScreen() {
    const [records, setRecords] = useState<ReconciliationRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [search, setSearch] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [isMatching, setIsMatching] = useState(false);
    const [matchMessage, setMatchMessage] = useState<string | null>(null);
    const [matchError, setMatchError] = useState<string | null>(null);

    // retrieve records
    useEffect(() => {
        const controller = new AbortController();

        async function loadRecords() {
            try {
                const data = await getReconciliation(controller.signal);

                if (!controller.signal.aborted) setRecords(data);
            } catch (error) {
                if (controller.signal.aborted) return;

                setError(
                    error instanceof Error ? error.message : "Unable to load records."
                );
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }
        
        loadRecords();

        return () => {
            controller.abort();
        };
    }, [refreshKey]);
    
    // refresh handler
    function handleRefresh() {
        setLoading(true);
        setError(null);
        setRefreshKey((previous) => previous + 1);
    }

    async function handleRunMatching() {
        setIsMatching(true);
        setMatchMessage(null);
        setMatchError(null);

        try {
            const result = await runMatching();
            
            if (result > 0) {
                setMatchMessage(`Successfully matched ${result} transaction${result === 1 ? "" : "s"}.`);
            } else if (result === 0){
                setMatchMessage("No new matches found.")
            }

            handleRefresh();
        } catch (error) {
            setMatchError(error instanceof Error ? error.message : "Unable to run matching.");
        } finally {
            setIsMatching(false);
        }
    }

    // calculate statistics
    const totalRecords = records.length;
    const matchedCount = records.filter((record) => record.status === "matched").length;
    const missingReceiptCount = records.filter((record) => record.status === "missing_receipt").length;
    const unmatchedReceiptCount = records.filter((record) => record.status === "unmatched_receipt").length;
    const needsReviewCount = records.filter((record) => record.status === "needs_review").length;
    const possibleMatchCount = records.filter((record) => record.status === "possible_match").length;
    const openCount = totalRecords - matchedCount;

    // search and status filtering
    const searchTerm = search.trim().toLowerCase();

    const filteredRecords = records.filter((record) => {
        const matchesStatus =
            statusFilter === "all" ||
            (statusFilter === "open" && record.status !== "matched") ||
            record.status === statusFilter;
        
        const matchesSearch = 
            (record.vendor ?? "")
                .toLowerCase()
                .includes(searchTerm) ||
            (record.description ?? "")
                .toLowerCase()
                .includes(searchTerm);

        return matchesStatus && matchesSearch;
    })

    // screen
    return(
        <main>
            <header>
                <h1>Reconciliation</h1>

                <p>
                    Review your card transactions and receipts.
                </p>

                <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={loading || isMatching}
                >
                    {loading ? "Refreshing..." : "Refresh"}
                </button>

                <button
                    type="button"
                    onClick={handleRunMatching}
                    disabled={isMatching || loading}
                >
                    {isMatching ? "Matching..." : "Run Matching"}
                </button>
            </header>

            {matchMessage && (
                <p role="status">{matchMessage}</p>
            )}

            {matchError && (
                <p role="alert">{matchError}</p>
            )}

            <section>
                <h2>Overview</h2>

                <p>Total records: {totalRecords}</p>

                <p>Matched: {matchedCount}</p>

                <p>Missing receipts: {missingReceiptCount}</p>

                <p>Unmatched receipts: {unmatchedReceiptCount}</p>

                <p>Needs review: {needsReviewCount}</p>

                <p>Possible matches: {possibleMatchCount}</p>
            </section>

            <section>
                <label htmlFor="reconciliation-search">
                    Search vendor
                </label>

                <input
                    id="reconciliation-search"
                    type="search"
                    placeholder="Search vendors or descriptions..."
                    value={search}
                    onChange={(event) => setSearch(event.currentTarget.value)}
                />

                <label htmlFor="status-filter">
                    Status
                </label>

                <select
                    id="status-filter"
                    value={statusFilter}
                    onChange={(event) =>
                        setStatusFilter(event.currentTarget.value as StatusFilter)
                    }
                >
                    <option value="all">
                        All records ({totalRecords})
                    </option>

                    <option value="open">
                        All open records ({openCount})
                    </option>

                    <option value="matched">
                        Matched ({matchedCount})
                    </option>

                    <option value="missing_receipt">
                        Missing receipt ({missingReceiptCount})
                    </option>

                    <option value="unmatched_receipt">
                        Unmatched receipt ({unmatchedReceiptCount})
                    </option>

                    <option value="needs_review">
                        Needs review ({needsReviewCount})
                    </option>

                    <option value="possible_match">
                        Possible match ({possibleMatchCount})
                    </option>
                </select>

                <button
                    type="button"
                    onClick={() => {
                        setSearch("");
                        setStatusFilter("all");
                    }}
                >
                    Clear filters
                </button>
            </section>

            {loading && (
                <p role="status">
                    Loading reconciliation records...
                </p>
            )}

            {error && (
                <p role="alert">{error}</p>
            )}

            {!loading && !error && records.length === 0 && (
                <p>
                    No records yet. Import a statement or add a receipt.
                </p>
            )}

            {!loading &&
                !error &&
                records.length > 0 &&
                filteredRecords.length === 0 && (
                    <p>No records match your filters.</p>
                )}

            {/* RECONCILIATION TABLE */}
            {!loading && !error && filteredRecords.length > 0 && (
                <section>
                    <p>Showing {filteredRecords.length} of {totalRecords} records</p>
                    
                    <div style={{overflowX: "auto"}}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Vendor</th>
                                    <th>Transaction date</th>
                                    <th>Receipt date</th>
                                    <th>Amount</th>
                                    <th>Card</th>
                                    <th>Category</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredRecords.map((record) => (
                                    <tr
                                        key={
                                            record.transaction_id !== null
                                            ? `transaction-${record.transaction_id}`
                                            : `receipt-${record.receipt_id}`
                                        }
                                    >
                                        <td>
                                            {record.vendor ?? record.description ?? "Unknown"}
                                        </td>

                                        <td>
                                            {formatDate(record.posted_on)}
                                        </td>

                                        <td>
                                            {formatDate(record.issued_on)}
                                        </td>

                                        <td>
                                            {formatCurrency(record.amount_cents)}
                                        </td>

                                        <td>
                                            {record.card ?? "Unknown"}
                                        </td>

                                        <td>
                                            {record.category}
                                        </td>

                                        <td>
                                            <StatusBadge status={record.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </main>
    );
}

