import { HttpError, requireUser, route } from "@/lib/api";
import { toHttpError } from "@/lib/ai";
import { analyzeImport, IMAGE_TYPES, MAX_IMAGES, MAX_TEXT_CHARS, MAX_UPLOAD_BYTES, type ImportAttachment } from "@/lib/services/import";

// Große PDFs brauchen mit Reasoning-Modellen gut eine Minute.
export const maxDuration = 300;

// POST multipart/form-data: text, file (PDF), images (mehrfach) – alles optional → Vorschau, noch nichts gespeichert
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
  const images = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);

  if (!text.trim() && !pdf && images.length === 0) throw new HttpError(400, "Bitte Text eingeben, ein PDF oder Bilder hochladen.");
  if (text.length > MAX_TEXT_CHARS) throw new HttpError(413, `Text ist zu lang (max. ${MAX_TEXT_CHARS.toLocaleString("de-DE")} Zeichen).`);
  if (pdf) {
    if (pdf.type !== "application/pdf" && !pdf.name.toLowerCase().endsWith(".pdf")) throw new HttpError(415, "Nur PDF-Dateien werden unterstützt.");
  }
  if (images.length > MAX_IMAGES) throw new HttpError(413, `Höchstens ${MAX_IMAGES} Bilder auf einmal.`);
  if (images.some((img) => !IMAGE_TYPES.includes(img.type))) throw new HttpError(415, "Bilder bitte als PNG, JPG, WebP oder GIF.");
  if ((pdf?.size ?? 0) + images.reduce((n, img) => n + img.size, 0) > MAX_UPLOAD_BYTES) {
    throw new HttpError(413, "Anhänge sind zu groß (zusammen max. 4 MB).");
  }

  const toAttachment = async (f: File): Promise<ImportAttachment> => ({
    name: f.name,
    mime: f.type || "application/pdf",
    base64: Buffer.from(await f.arrayBuffer()).toString("base64"),
  });

  try {
    return await analyzeImport(user, {
      text,
      pdf: pdf ? await toAttachment(pdf) : undefined,
      images: await Promise.all(images.map(toAttachment)),
    });
  } catch (err) {
    throw toHttpError(err);
  }
});
