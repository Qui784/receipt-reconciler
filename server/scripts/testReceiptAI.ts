import { readFile } from "node:fs/promises";
import { extractReceiptAI } from "../src/services/receiptAI";

const imagePath = process.argv[2];

if (!imagePath) {
    console.error("Please provide a receipt image path.");
    process.exit(1);
}

try {
    const image = await readFile(imagePath);

    console.time("Extraction time");

    const receipt = await extractReceiptAI(image);

    console.timeEnd("Extraction time");
    console.log(receipt);
} catch (error) {
    console.error("Extraction failed:", error);
    process.exitCode = 1;
}