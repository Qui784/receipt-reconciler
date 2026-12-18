/* Reusable card dropdown */
import type { CardAccount } from "../types";

type AccountSelectProps = {
    accounts: CardAccount[];
    value: number | null;
    onSelect: (id: number | null) => void;
    disabled?: boolean;
    placeholder?: string;
};

// create the component
export default function AccountSelect({
    accounts,
    value,
    onSelect,
    disabled = false,
    placeholder = 'Choose a card'
}: AccountSelectProps) {
    return (
        <label>
            Card account

            <select
                value={value ?? ''}
                disabled={disabled}
                onChange={(event) => {
                    const selected = event.currentTarget.value;
                    onSelect(selected === '' ? null : Number(selected));
                }}
            >
                <option value="">{placeholder}</option>

                {accounts.map((account) => (
                    <option
                        key={account.id}
                        value={account.id}
                    >
                        {account.label}
                    </option>
                ))}
            </select>
        </label>
    );
}