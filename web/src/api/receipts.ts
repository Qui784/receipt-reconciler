import type { NewReceipt, SavedReceipt } from "../types";

export async function createReceipt(
    receipt: NewReceipt
): Promise<SavedReceipt> {

    const response = await fetch("/api/receipts", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(receipt)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Failed to save receipt.");
    }

    return data;
}