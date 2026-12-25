/* Converts raw text into structured information */
export type ParsedReceipt = {
    vendor: string | null;
    issuedOn: string | null;
    amount: string | null;
};

// clean up inconsistent spacing and blank lines
function normalizeLines(text: string): string[] {
    return text
        .split(/\r?\n/)
        .map((line) => line.trim().replace(/\s+/g, " "))
        .filter((line) => line.length > 0);
}

// extract the purchase date
function extractDate(text: string): string | null {
    const pattern = /\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/g;
    const dates = new Set<string>();

    for (const match of text.matchAll(pattern)) {
        const month = match[1].padStart(2, "0");
        const day = match[2].padStart(2, "0");

        const year = match[3].length === 2 ? `20${match[3]}` : match[3];

        const formattedDate = `${year}-${month}-${day}`;

        const date = new Date(`${formattedDate}T00:00:00Z`);

        if (
            Number(year) >= 2000 &&
            Number(year) <= new Date().getFullYear() &&
            Number.isFinite(date.getTime()) &&
            date.toISOString().startsWith(formattedDate)
        ) {
            dates.add(formattedDate);
        }
    }

    return dates.size === 1 ? [...dates][0] : null;
}

// extract the total amount
function extractTotal(lines: string[]): string | null {
    const amounts = new Set<string>();

    let hasTotalLabel = false;

    const pattern = /^(total(?: sale)?|grand total|usd\$)\s*:?\s*(?:us[db])?\s*\$?\s*(\d+\.\d{2})$/i;

    for (const line of lines) {
        const match = line.match(pattern);

        if (!match) continue;

        const label = match[1];
        const amount = match[2];

        if (!/^usd/i.test(label)) {
            hasTotalLabel = true;
        }

        amounts.add(amount);
    }

    if (!hasTotalLabel || amounts.size !== 1) {
        return null;
    }

    return [...amounts][0];
}

// extract the vendor
function extractVendor(lines: string[]): string | null {
    const header = lines.slice(0,5).join("\n");

    const knownVendor = header.match(/\b(?:Walmart | Wawa)\b/i);

    if (knownVendor) {
        return knownVendor[0];
    }

    const firstLine = lines[0] ?? "";
    const looksLikeVendor = /^[a-z][a-z `&.-]{3,49}$/i.test(firstLine);
    const isPromotional = /^(see |thank |welcome |receipt\b)/i.test(firstLine);

    if (looksLikeVendor && isPromotional) {
        return firstLine;
    }

    return null;
}

export function parseReceiptText(text: string): ParsedReceipt {
    const lines = normalizeLines(text);

    return {
        vendor: extractVendor(lines),
        issuedOn: extractDate(text),
        amount: extractTotal(lines),
    };
}