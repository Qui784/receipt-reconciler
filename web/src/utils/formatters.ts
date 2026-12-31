/* Format dates and monetary amounts */

// format currency
export function formatCurrency(cents: string): string {
    const amount = BigInt(cents);
    const negative = amount < 0n;
    const absoluteAmount = negative ? -amount : amount;
    const dollars = absoluteAmount / 100n;
    const remainingCents = absoluteAmount % 100n;
    const formattedDollars = dollars.toLocaleString("en-US");
    const formattedCents = remainingCents.toString().padStart(2, "0");

    return `${negative ? "-" : ""}$${formattedDollars}.${formattedCents}`;
}

// format dates
export function formatDate(
    date: string | null
): string {
    if (!date) return "-";

    const [year, month, day] = date.split("-");

    return `${month}/${day}/${year}`;
}