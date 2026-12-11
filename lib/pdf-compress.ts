export type PdfCompressionResult = {
  blob: Blob;
  originalBytes: number;
  outputBytes: number;
  reduced: boolean;
  warnings: string[];
};

export type PdfCompressor = {
  compress(file: Blob): Promise<PdfCompressionResult>;
  terminate(): void;
};

/** Creates the local QPDF worker only when a user starts PDF compression. */
export async function createPdfCompressor(): Promise<PdfCompressor> {
  const { createQpdf } = await import("@mssio/qpdf-wasm");
  const qpdf = await createQpdf();
  return {
    async compress(file) {
      // qpdf may transfer and detach the input Uint8Array to its worker. Keep
      // the original File as the lossless fallback rather than reusing a buffer
      // whose byteLength can become zero after postMessage transfer.
      const originalBytes = file.size;
      const result = await qpdf.compress(new Uint8Array(await file.arrayBuffer()), { level: 9 });
      const reduced = result.output.byteLength > 0 && result.output.byteLength < originalBytes;
      const blob = reduced ? new Blob([result.output], { type: "application/pdf" }) : new Blob([file], { type: "application/pdf" });
      return {
        blob,
        originalBytes,
        outputBytes: blob.size,
        reduced,
        warnings: result.warnings,
      };
    },
    terminate() { qpdf.terminate(); },
  };
}
