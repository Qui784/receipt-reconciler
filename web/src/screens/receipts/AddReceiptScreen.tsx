/* Manual Receipt Entry Screen */
import { useState } from "react";
import type { CardAccount } from "../../types";
import AccountSelect from "../../components/AccountSelect";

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

    function handleSaveReceipt() {
        const receipt = {
            vendor: vendor.trim(),
            issued_on: issuedOn,
            amount: amount.trim(),
            card_account_id: accountId
        };
        console.log('Receipt:', receipt);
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
                    required
                />
            </label>

            <AccountSelect
                accounts={accounts}
                value={accountId}
                onSelect={setAccountId}
                placeholder="Unknown card"
            />

            <button
                type="button"
                onClick={handleSaveReceipt}
                disabled={
                    vendor.trim() === '' ||
                    issuedOn === '' ||
                    amount.trim() === ''
                }
            >
                Save Receipt
            </button>
        </main>
    );
}