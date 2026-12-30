export function isValidPurchaseDate(value: string): boolean {
    // check if text has the right shape
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    // return the date if it exists
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

// convert dollars to cents
export function parseAmountCents(value: string): bigint | null {
    const parts = /^([+-]?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);
    if (!parts) return null;

    const [, sign, dollars, fraction = ""] = parts;
    const wholeDollars = dollars.replace(/^0+/, "") || "0";
    if (wholeDollars.length > 17) return null;

    const cents = BigInt(wholeDollars) * 100n + BigInt(fraction.padEnd(2, "0"));
    const signedCents = sign === "-" ? -cents : cents;

    const min = -(2n ** 63n);
    const max = 2n ** 63n - 1n;
    if (signedCents < min || signedCents > max) return null;

    return signedCents;
}