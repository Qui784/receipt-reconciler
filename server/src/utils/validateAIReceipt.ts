/* Verifies and cleans AI-generated data */
import { isValidPurchaseDate, parseAmountCents } from "./validation";

export type AIReceipt = {
    vendor: string | null;
    issuedOn: string | null;
    amount: string | null;
};

export function validateAIReceipt(
    data: unknown
): AIReceipt {
    if (
        typeof data !== "object" ||
        data === null ||
        Array.isArray(data)
    ) {
        throw new Error("Invalid AI response.");
    }

    const receipt = data as Record<string, unknown>;

    for (const field of ["vendor", "issuedOn", "amount"]) {
        if (
            !Object.hasOwn(receipt, field) ||
            (
                receipt[field] !== null &&
                typeof receipt[field] !== "string"
            )
        ) {
            throw new Error("Unexpected AI response structure.")
        }
    }

    // validate vendor
    const vendor = typeof receipt.vendor === "string" &&
        receipt.vendor.trim().length > 0 ? receipt.vendor.trim() : null;

    // validate purchase date
    const issuedOn = typeof receipt.issuedOn === "string" &&
        isValidPurchaseDate(receipt.issuedOn) ? receipt.issuedOn : null;

    // validate amount
    const amount = typeof receipt.amount === "string" &&
    /^\d+\.\d{2}$/.test(receipt.amount) &&
    parseAmountCents(receipt.amount) !== null ? receipt.amount : null;

    return {
        vendor,
        issuedOn,
        amount
    };
}