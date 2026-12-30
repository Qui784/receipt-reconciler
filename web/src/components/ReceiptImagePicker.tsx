/* Image selection, preview, and removal */
import { useEffect, useState, useRef, type ChangeEvent } from "react";

// props definition
type ReceiptImagePickerProps = {
    image: File | null;
    onImageChange: (file: File | null) => void;
}

export default function ReceiptImagePicker({
    image,
    onImageChange,
}: ReceiptImagePickerProps) {
    const [imageError, setImageError] = useState<string | null>(null);
    const previewRef = useRef<HTMLImageElement>(null);

    useEffect(() => {
        const preview = previewRef.current;

        if (!image || !preview) return;

        const url = URL.createObjectURL(image);

        preview.src = url;

        return () => {
            URL.revokeObjectURL(url);
        };
    }, [image]);

    function handleImageChange(
        event: ChangeEvent<HTMLInputElement>
    ) {
        const file = event.currentTarget.files?.[0];

        event.currentTarget.value = "";

        if (!file) return;

        setImageError(null);

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setImageError("Please select a JPG, PNG, or WebP image.");
            return;
        }

        const maxSize = 10 * 1024 * 1024;

        if (file.size > maxSize) {
            setImageError("Image must be 10 MB or smaller.");
            return;
        }

        onImageChange(file);
    }

    return(
        <section>
            <h2>Receipt Image</h2>
            <label htmlFor="receipt-image">
                Choose a receipt image
            </label>

            <input
                id="receipt-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
            />

            <label htmlFor="receipt-camera">
                Take a photo
            </label>

            <input
                id="receipt-camera"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageChange}
            />

            {imageError && (
                <p role="alert">{imageError}</p>
            )}

            {image && (
                <div>
                    <h3>Receipt Preview</h3>

                    <img
                        ref={previewRef}
                        alt="Selected receipt"
                        width={300}
                    />

                    <p>{image.name}</p>

                    <button
                        type="button"
                        onClick={() => {
                            setImageError(null);
                            onImageChange(null);
                        }}
                    >
                        Remove Image
                    </button>
                </div>
            )}
        </section>
    );
}