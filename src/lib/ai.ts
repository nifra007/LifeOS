import OpenAI from "openai";
import { HttpError } from "@/lib/api";

// Über OPENAI_MODEL austauschbar, z. B. "gpt-6.2-sol" für geringere Kosten.
const DEFAULT_MODEL = "gpt-6.2-astra";

export const aiModel = () => process.env.OPENAI_MODEL || DEFAULT_MODEL;

/** Fehlt der Key, gibt es eine klare Meldung statt eines SDK-Fehlers. */
export class MissingApiKeyError extends Error {}

export function openai() {
  if (!process.env.OPENAI_API_KEY) throw new MissingApiKeyError();
  return new OpenAI();
}

/** Prüft eine Antwort auf Ablehnung oder Abbruch und liefert den Text. */
export function responseText(response: OpenAI.Responses.Response) {
  const refused = response.output.some(
    (item) => item.type === "message" && item.content.some((c) => c.type === "refusal"),
  );
  if (refused || response.incomplete_details?.reason === "content_filter") {
    throw new Error("Die KI konnte diese Daten nicht verarbeiten.");
  }
  if (response.incomplete_details?.reason === "max_output_tokens") {
    throw new Error("Die Antwort der KI wurde abgeschnitten – bitte mit weniger Inhalt erneut versuchen.");
  }
  const text = response.output_text.trim();
  if (!text) throw new Error("Leere Antwort der KI.");
  return text;
}

/** Übersetzt KI-Fehler in verständliche HTTP-Fehler für die API-Routen. */
export function toHttpError(err: unknown): unknown {
  if (err instanceof HttpError) return err;
  if (err instanceof MissingApiKeyError) return new HttpError(503, "Kein OpenAI API-Key konfiguriert (OPENAI_API_KEY).");
  if (err instanceof OpenAI.AuthenticationError) return new HttpError(503, "Kein gültiger OpenAI API-Key konfiguriert (OPENAI_API_KEY).");
  // OpenAI meldet fehlendes Guthaben ebenfalls mit Status 429.
  if (err instanceof OpenAI.RateLimitError && (err.type === "insufficient_quota" || err.code === "insufficient_quota" || err.code === "credit_balance_exhausted"))
    return new HttpError(402, "Kein OpenAI-Guthaben mehr – unter platform.openai.com → Settings → Billing aufladen.");
  if (err instanceof OpenAI.RateLimitError) return new HttpError(429, "KI-Rate-Limit erreicht – bitte später erneut versuchen.");
  if (err instanceof OpenAI.NotFoundError) return new HttpError(502, "Das KI-Modell wurde nicht gefunden – OPENAI_MODEL prüfen.");
  if (err instanceof OpenAI.APIError) return new HttpError(502, `KI-Fehler (${err.status ?? "?"}): ${err.message}`);
  if (err instanceof Error) return new HttpError(400, err.message);
  return err;
}
