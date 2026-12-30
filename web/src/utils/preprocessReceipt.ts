/* Prepare images for recognition */
export async function preprocessReceipt(
    image: File
): Promise<HTMLCanvasElement> {
    const bitmap = await createImageBitmap(image);

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
        bitmap.close();
        throw new Error("Unable to create canvas context.");
    }

    // increase the dimensions of smaller images
    const targetWidth = 1600;
    const maxDimension = 3200;

    const scale = Math.min(
        3,
        Math.max(1, targetWidth / bitmap.width),
        maxDimension / Math.max(bitmap.width, bitmap.height)
    );

    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    // draw the resized image
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    try {
        context.drawImage(
            bitmap,         // source image
            0,              // starting horiz coord
            0,              // starting vert coord
            canvas.width,   // desired image width
            canvas.height   // desired image height
        );
    } finally {
        bitmap.close();
    }

    // access individual pixels
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    // contrast multiplier
    const contrast = 1.5;

    // grayscale conversion
    for (let i = 0; i < pixels.length; i+= 4) {
        const red = pixels[i];
        const green = pixels[i + 1];
        const blue = pixels[i + 2];

        const gray =
            0.299 * red +
            0.587 * green +
            0.114 * blue;
        
        const enhanced = (gray - 128) * contrast + 128;

        const intensity = Math.max(0, Math.min(255, enhanced));

        pixels[i] = intensity;
        pixels[i + 1] = intensity;
        pixels[i + 2] = intensity;

        pixels[i] = gray;
        pixels[i + 1] = gray;
        pixels[i + 2] = gray;
    }

    context.putImageData(imageData, 0, 0);

    return canvas;
}