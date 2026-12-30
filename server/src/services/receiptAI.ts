/* Handles communication with Ollama */
import { receiptPrompt, receiptSchema } from "../prompts/receiptPrompt";
import { validateAIReceipt, type AIReceipt } from "../utils/validateAIReceipt";

// define Ollama configuration
const OLLAMA_URL = "http://127.0.0.1:11434/api/chat";
const OLLAMA_MODEL = "qwen3-vl:4b";

export async function extractReceiptAI(
    image: Buffer
): Promise<AIReceipt> {
    // convert image to Base64
    const base64Image = image.toString("base64");

    // send request to Ollama
    const response = await fetch(OLLAMA_URL, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            model: OLLAMA_MODEL,

            messages: [
                {
                    role: "user",
                    content: receiptPrompt,
                    images: [base64Image]
                }
            ],

            format: receiptSchema,

            stream: false,

            options: {
                temperature: 0
            }
        }),

        signal: AbortSignal.timeout(120000)
    });

    // handle unsuccessful requests
    if (!response.ok) {
        throw new Error(
            `Ollama request failed: ${response.status}`
        );
    }

    // extract generated JSON
    const result = await response.json();

    if (typeof result?.message?.content !== "string") {
        throw new Error("Ollama returned an invalid response.")
    }

    const extractedData: unknown = JSON.parse(
        result.message.content
    );

    return validateAIReceipt(extractedData);
}