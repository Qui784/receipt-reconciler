import type { NewReceipt, SavedReceipt } from "../types";
import type { ParsedReceipt } from "../utils/parseReceiptText";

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

export async function extractReceiptAI( image: File ): Promise<ParsedReceipt> {
    const response = await fetch("/api/receipts/extract", {
        method: "POST",

        headers: {
            "Content-Type": image.type
        },

        body: image
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.error || "Failed to extract receipt information."
        );
    }

    if (!data) {
        throw new Error("The server returned an invalid response.");
    }

    return data;
}