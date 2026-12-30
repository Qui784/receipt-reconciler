/* Statement API Requests */
import type { StatementImportResult } from "../types";

export async function importStatement(
    accountId: number,
    file: File
): Promise<StatementImportResult> {
    const response = await fetch(
        `/api/imports/accounts/${accountId}/statements`,
        {
            method: "POST",
            headers: {
                "Content-Type": "text/csv",
                "X-Filename": file.name
            },
            body: file
        }
    );

    const data = await response.json();

    if (!response.ok) {
        const message = data.error || "Failed to import statement.";

        if (data.record !== undefined) {
            throw new Error(`Record ${data.record}: ${message}`);
        }

        throw new Error(message);
    }
    
    return data;
}