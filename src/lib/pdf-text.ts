"use client";

/**
 * Liest den Text eines PDFs im Browser aus (pdf.js). Für PDFs, die zu groß für den Upload sind
 * (Vercel erlaubt max. 4,5 MB pro Request) – an die KI geht dann nur der Text.
 * Gescannte PDFs ohne Textebene liefern einen leeren String.
 */
export async function extractPdfText(file: File, onProgress?: (page: number, total: number) => void): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerPort) {
    pdfjs.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  }

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      let line = "";
      const lines: string[] = [];
      for (const item of content.items) {
        if (!("str" in item)) continue;
        line += item.str;
        if (item.hasEOL) {
          lines.push(line);
          line = "";
        }
      }
      if (line) lines.push(line);
      const pageText = lines
        .map((l) => l.replace(/\s+/g, " ").trim())
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      if (pageText) pages.push(`[Seite ${n}]\n${pageText}`);
      page.cleanup();
      onProgress?.(n, doc.numPages);
    }
    return pages.join("\n\n");
  } finally {
    await task.destroy();
  }
}
