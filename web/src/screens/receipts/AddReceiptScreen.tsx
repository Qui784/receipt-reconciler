/* Manual Receipt Entry Screen */
import { useState } from "react";
import { createReceipt } from "../../api/receipts";
import AccountSelect from "../../components/AccountSelect";
import ReceiptImagePicker from "../../components/ReceiptImagePicker";
import type { CardAccount, SavedReceipt } from "../../types";
import { parseReceiptText, type ParsedReceipt } from "../../utils/parseReceiptText";
import { preprocessReceipt } from "../../utils/preprocessReceipt";
import { scanReceipt } from "../../utils/receiptOCR";

type AddReceiptScreenProps = {
    accounts: CardAccount[];
};

export default function AddReceiptScreen({
    accounts
}: AddReceiptScreenProps) {
    const [vendor, setVendor] = useState('');
    const [issuedOn, setIssuedOn] = useState('');
    const [amount, setAmount] = useState('');
    const [accountId, setAccountId] = useState<number | null>(null);
    
    const [receiptImage, setReceiptImage] = useState<File | null>(null);

    const [isScanning, setIsScanning] = useState(false);
    const [scanProgress, setScanProgress] = useState(0);
    const [extractedText, setExtractedText] = useState("");
    const [scanError, setScanError] = useState<string | null>(null);
   
    const [parsedReceipt, setParsedReceipt] = useState<ParsedReceipt | null>(null);

    const [isSaving, setIsSaving] = useState(false);
    const [savedReceipt, setSavedReceipt] = useState<SavedReceipt | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function handleSaveReceipt( event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving || isScanning) return;

        const receipt = {
            vendor: vendor.trim(),
            issued_on: issuedOn,
            amount: amount.trim(),
            card_account_id: accountId
        };

        setIsSaving(true);
        setError(null);
        setSavedReceipt(null);

        try {
            const result = await createReceipt(receipt);

            setSavedReceipt(result);

            setVendor("");
            setIssuedOn("");
            setAmount("");
            setAccountId(null);
            handleReceiptImageChange(null);
        } catch (error) {
            if (error instanceof Error) {
                setError(error.message);
            } else {
                setError("An unexpected error occurred.");
            }
        } finally {
            setIsSaving(false);
        }

    }

    async function handleScanReceipt(enhance: boolean) {
        // guard clause
        if (!receiptImage || isScanning || isSaving) return;

        setIsScanning(true);
        setScanProgress(0);
        setExtractedText("");
        setScanError(null);
        setParsedReceipt(null);

        // call the OCR utility
        try {
            const imageToScan = enhance ? await preprocessReceipt(receiptImage) : receiptImage;
            const text = await scanReceipt(
                imageToScan,
                setScanProgress
            );

            if (!text) {
                setScanError(
                    "No text detected. Try a clearer image."
                );
                return;
            }

            setExtractedText(text);

            const parsed = parseReceiptText(text);

            setParsedReceipt(parsed);
        } catch (error) {
            console.error("Receipt scanning failed:", error);

            setScanError(
                "Unable to scan this receipt. Try another image or enter the details manually."
            );
        } finally {
            setIsScanning(false);
        }
    }

    // clear the previous scan when selected image changes
    function handleReceiptImageChange(file: File | null) {
        setReceiptImage(file);
        setExtractedText("");
        setScanProgress(0);
        setScanError(null);
        setParsedReceipt(null);

        if (file && receiptImage) {
            setVendor("");
            setIssuedOn("");
            setAmount("");
            setAccountId(null);
        }
    }

    function handleApplyReceipt() {
        if (!parsedReceipt) return;

        if (parsedReceipt.vendor) {
            setVendor(parsedReceipt.vendor);
        }

        if (parsedReceipt.issuedOn) {
            setIssuedOn(parsedReceipt.issuedOn);
        }

        if (parsedReceipt.amount) {
            setAmount(parsedReceipt.amount);
        }
    }

    return (
        <main>
            <h1>Add Receipt</h1>
            <p>Enter your receipt information below.</p>

            <fieldset disabled={isScanning || isSaving}>
                <ReceiptImagePicker
                    image={receiptImage}
                    onImageChange={handleReceiptImageChange}
                />
            </fieldset>

            {/* Scan receipt button */}
            {receiptImage && (
                <div>
                    <button
                        type="button"
                        onClick={() => handleScanReceipt(false)}
                        disabled={isScanning || isSaving}
                    >
                        Scan Original
                    </button>

                    <button
                        type="button"
                        onClick={() => handleScanReceipt(true)}
                        disabled={isScanning || isSaving}
                    >
                        Scan Enhanced
                    </button>
                </div>
                
            )}

            {/* Display scanning progress */}
            {isScanning && (
                <div>
                    <p>
                        {scanProgress === 0
                        ? "Preparing scanner..."
                        : `Scanning receipt... ${scanProgress}%`}
                    </p>

                    <progress
                        aria-label="Receipt scanning progress"
                        value={scanProgress}
                        max={100}
                    />
                </div>
            )}

            {/* Display scanning errors */}
            {scanError && (
                <p role="alert">{scanError}</p>
            )}

            {/* Display the extracted text */}
            {extractedText && (
                <section>
                    <h2>Extracted Receipt Text</h2>
                    <pre>{extractedText}</pre>
                </section>
            )}

            {/* Display the extracted information */}
            {parsedReceipt && (
                <section>
                    <h2>Detected Receipt Information</h2>

                    <p>
                        Vendor: {parsedReceipt.vendor ?? "Not detected"}
                    </p>

                    <p>
                        Date: {parsedReceipt.issuedOn ?? "Not detected"}
                    </p>

                    <p>
                        Amount:{" "}
                        {parsedReceipt.amount ? `$${parsedReceipt.amount}` : "Not detected"}
                    </p>

                    <button
                        type="button"
                        onClick={handleApplyReceipt}
                        disabled={
                            isScanning || isSaving || !(
                                parsedReceipt.vendor ||
                                parsedReceipt.issuedOn ||
                                parsedReceipt.amount
                            )
                        }
                    >Use Detected Information</button>
                </section>
            )}
            
            <form onSubmit={handleSaveReceipt}>
                <label>
                Vendor

                <input
                    type="text"
                    placeholder="Office Depot"
                    value={vendor}
                    onChange={(event) =>
                        setVendor(event.currentTarget.value)
                    }
                    disabled={isSaving}
                    required
                />
                </label>

                <label>
                    Purchase date

                    <input
                        type="date"
                        value={issuedOn}
                        onChange={(event) => 
                            setIssuedOn(event.currentTarget.value)
                        }
                        disabled={isSaving}
                        required
                    />
                </label>
                
                <label>
                    Amount (USD)

                    <input
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={amount}
                        onChange={(event) =>
                            setAmount(event.currentTarget.value)
                        }
                        disabled={isSaving}
                        required
                    />
                </label>

                <AccountSelect
                    accounts={accounts}
                    value={accountId}
                    onSelect={setAccountId}
                    placeholder="Unknown card"
                    disabled={isSaving}
                />

                 <button
                    type="submit"
                    disabled={
                        isSaving ||
                        vendor.trim() === '' ||
                        issuedOn === '' ||
                        amount.trim() === '' ||
                        isScanning
                    }
                >
                    {isSaving ? "Saving..." : "Save Receipt"}
                </button>
            </form>

            {savedReceipt && (
                <div role="status">
                    <h3>Receipt saved successfully!</h3>
                    <p>Receipt ID: {savedReceipt.id}</p>
                    <p>Vendor: {savedReceipt.vendor}</p>
                </div>
            )}

            {error && (
                <div role="alert">
                    <h3>Could not save receipt</h3>
                    <p>{error}</p>
                </div>
            )}
        </main>
    );
}