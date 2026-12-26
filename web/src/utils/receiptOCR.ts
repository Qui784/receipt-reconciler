/* Image Recognition: convert an image to text */
import { createWorker } from "tesseract.js";

export async function scanReceipt(
    image: File | HTMLCanvasElement,
    onProgress: (progress: number) => void
): Promise<string> {
    const worker = await createWorker("eng", 1, {
        logger: (message) => {
            if (message.status === "recognizing text") {
                onProgress(Math.round(message.progress * 100));
            }
        },
    });

    try {
        const result = await worker.recognize(image);

        return result.data.text.trim();
    } finally {
        await worker.terminate();
    }
}