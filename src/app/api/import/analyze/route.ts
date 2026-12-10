import { HttpError, requireUser, route } from "@/lib/api";
import { toHttpError } from "@/lib/ai";
import { analyzeImport, MAX_PDF_BYTES, MAX_TEXT_CHARS } from "@/lib/services/import";

// Große PDFs brauchen mit Reasoning-Modellen gut eine Minute.
export const maxDuration = 300;

// POST multipart/form-data: text (optional), file (PDF, optional) → Vorschau, noch nichts gespeichert
export const POST = route(async (req) => {
  const user = await requireUser();
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new HttpError(400, "Ungültige Formulardaten");
  }
  const text = String(form.get("text") ?? "");
  const file = form.get("file");
  const pdf = file instanceof File && file.size > 0 ? file : null;

  if (!text.trim() && !pdf) throw new HttpError(400, "Bitte Text eingeben oder ein PDF hochladen.");
  if (text.length > MAX_TEXT_CHARS) throw new HttpError(413, `Text ist zu lang (max. ${MAX_TEXT_CHARS.toLocaleString("de-DE")} Zeichen).`);
  if (pdf) {
    if (pdf.type !== "application/pdf" && !pdf.name.toLowerCase().endsWith(".pdf")) throw new HttpError(415, "Nur PDF-Dateien werden unterstützt.");
    if (pdf.size > MAX_PDF_BYTES) throw new HttpError(413, "Das PDF ist zu groß (max. 4 MB).");
  }

  try {
    return await analyzeImport(user, {
      text,
      pdf: pdf ? { name: pdf.name, base64: Buffer.from(await pdf.arrayBuffer()).toString("base64") } : undefined,
    });
  } catch (err) {
    throw toHttpError(err);
  }
});
