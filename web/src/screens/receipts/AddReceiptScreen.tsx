/* Manual Receipt Entry Screen */
import { useState } from "react";
import type { CardAccount } from "../../types";
import AccountSelect from "../../components/AccountSelect";
import { createReceipt } from "../../api/receipts";
import type { SavedReceipt } from "../../types";

type AddReceiptScreenProps = {
    accounts: CardAccount[];
};

export default function AddReceiptScreen({
    accounts
}: AddReceiptScreenProps) {
    const [vendor, setVendor] = useState('');
    const [issuedOn, setIssuedOn] = useState('');
    const [amount, setAmount] = useState('');

    const [accountId, setAccountId] = useState<number | null>(null);

    const [isSaving, setIsSaving] = useState(false);
    const [savedReceipt, setSavedReceipt] = useState<SavedReceipt | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function handleSaveReceipt() {
        if (isSaving) return;

        const receipt = {
            vendor: vendor.trim(),
            issued_on: issuedOn,
            amount: amount.trim(),
            card_account_id: accountId
        };

        setIsSaving(true);
        setError(null);
        setSavedReceipt(null);

        try {
            const result = await createReceipt(receipt);

            setSavedReceipt(result);

            setVendor("");
            setIssuedOn("");
            setAmount("");
            setAccountId(null);
        } catch (error) {
            if (error instanceof Error) {
                setError(error.message);
            } else {
                setError("An unexpected error occurred.");
            }
        } finally {
            setIsSaving(false);
        }

    }

    return (
        <main>
            <h1>Add Receipt</h1>
            <p>Enter your receipt information below.</p>
            
            <label>
                Vendor

                <input
                    type="text"
                    placeholder="Office Depot"
                    value={vendor}
                    onChange={(event) =>
                        setVendor(event.currentTarget.value)
                    }
                    disabled={isSaving}
                    required
                />
            </label>

            <label>
                Purchase date

                <input
                    type="date"
                    value={issuedOn}
                    onChange={(event) => 
                        setIssuedOn(event.currentTarget.value)
                    }
                    disabled={isSaving}
                    required
                />
            </label>
            
            <label>
                Amount (USD)

                <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={amount}
                    onChange={(event) =>
                        setAmount(event.currentTarget.value)
                    }
                    disabled={isSaving}
                    required
                />
            </label>

            <AccountSelect
                accounts={accounts}
                value={accountId}
                onSelect={setAccountId}
                placeholder="Unknown card"
                disabled={isSaving}
            />

            <button
                type="button"
                onClick={handleSaveReceipt}
                disabled={
                    isSaving ||
                    vendor.trim() === '' ||
                    issuedOn === '' ||
                    amount.trim() === ''
                }
            >
                {isSaving ? "Saving..." : "Save Receipt"}
            </button>

            {savedReceipt && (
                <div role="status">
                    <h3>Receipt saved successfully!</h3>
                    <p>Receipt ID: {savedReceipt.id}</p>
                    <p>Vendor: {savedReceipt.vendor}</p>
                </div>
            )}

            {error && (
                <div role="alert">
                    <h3>Could not save receipt</h3>
                    <p>{error}</p>
                </div>
            )}
        </main>
    );
}