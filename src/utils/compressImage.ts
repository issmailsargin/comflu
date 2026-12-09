/**
 * Vible Ads / Comflu Ultra-Fast Client-Side Image Compression Pipeline
 * Resizes images to max 512x512 with WebP / high-efficiency JPEG encoding.
 * Reduces 5MB payload down to ~30-40KB for sub-second network transmission.
 */

export interface CompressionResult {
  base64: string; // Clean data URL (e.g. data:image/webp;base64,...)
  rawBase64: string; // Without data prefix for direct Gemini API ingestion
  mimeType: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  reductionPercentage: number;
  width: number;
  height: number;
  processingTimeMs: number;
}

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0 (default: 0.8)
  preferredFormat?: 'image/webp' | 'image/jpeg';
}

/**
 * Compresses an image File, Blob, or base64 DataURL in the browser using HTML5 Canvas.
 */
export async function compressImage(
  input: File | Blob | string,
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const startTime = performance.now();
  const {
    maxWidth = 512,
    maxHeight = 512,
    quality = 0.8,
    preferredFormat = 'image/webp'
  } = options;

  let originalSizeBytes = 0;
  let sourceUrl = '';

  if (typeof input === 'string') {
    sourceUrl = input;
    // Estimate original base64 size
    const base64Length = input.length - (input.indexOf(',') + 1);
    originalSizeBytes = Math.round((base64Length * 3) / 4);
  } else {
    originalSizeBytes = input.size;
    sourceUrl = URL.createObjectURL(input);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      // Clean up object URL if created
      if (typeof input !== 'string') {
        URL.revokeObjectURL(sourceUrl);
      }

      try {
        let width = img.width;
        let height = img.height;

        // Calculate aspect ratio keeping dimensions within maxWidth x maxHeight
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          throw new Error('Canvas 2D context creation failed');
        }

        // High quality downsampling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Draw image onto canvas
        ctx.drawImage(img, 0, 0, width, height);

        // Attempt WebP export first, fallback to JPEG
        let mimeType = preferredFormat;
        let compressedDataUrl = '';

        try {
          compressedDataUrl = canvas.toDataURL(mimeType, quality);
          // If browser doesn't support WebP export, it returns image/png
          if (!compressedDataUrl.startsWith(`data:${mimeType}`)) {
            mimeType = 'image/jpeg';
            compressedDataUrl = canvas.toDataURL(mimeType, quality);
          }
        } catch {
          mimeType = 'image/jpeg';
          compressedDataUrl = canvas.toDataURL(mimeType, quality);
        }

        // Calculate compressed size
        const rawBase64 = compressedDataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
        const compressedSizeBytes = Math.round((rawBase64.length * 3) / 4);
        const reductionPercentage = originalSizeBytes > 0
          ? Math.max(0, Number((((originalSizeBytes - compressedSizeBytes) / originalSizeBytes) * 100).toFixed(1)))
          : 0;

        const processingTimeMs = Math.round(performance.now() - startTime);

        resolve({
          base64: compressedDataUrl,
          rawBase64,
          mimeType,
          originalSizeBytes,
          compressedSizeBytes,
          reductionPercentage,
          width,
          height,
          processingTimeMs,
        });
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = (err) => {
      if (typeof input !== 'string') {
        URL.revokeObjectURL(sourceUrl);
      }
      reject(new Error('Failed to load image for compression'));
    };

    img.src = sourceUrl;
  });
}
