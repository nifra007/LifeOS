"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import { useSWRConfig } from "swr";
import { toast } from "sonner";
import {
  CheckCheckIcon,
  CompassIcon,
  FileTextIcon,
  FileUpIcon,
  ImageIcon,
  InfoIcon,
  LibraryIcon,
  LoaderIcon,
  MoonStarIcon,
  QuoteIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/client";
import { extractPdfText } from "@/lib/pdf-text";
import { shrinkImage } from "@/lib/image-resize";
import { cn } from "@/lib/utils";
import type { ImportDraft } from "@/lib/types";

// Bis 4 MB geht das PDF selbst an die KI (Vercel erlaubt max. 4,5 MB pro Request, die KI sieht dann auch
// Bilder und Tabellen). Größere PDFs liest der Browser aus und schickt nur den Text.
const MAX_UPLOAD_MB = 4;
const MAX_PDF_MB = 50;
// Wie in src/lib/services/import.ts (dort serverseitig geprüft):
const MAX_TEXT_CHARS = 100_000;
const MAX_IMAGES = 10;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MB = 1024 * 1024;

const isPdf = (f: File) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
type Img = { id: string; file: File; url: string };

type Section = "principles" | "quotes" | "days" | "informations";
const key = (s: Section, i: number) => `${s}:${i}`;

const DAY_FIELDS: { k: keyof ImportDraft["days"][number]; label: string; unit?: string }[] = [
  { k: "energy", label: "Energie", unit: "/10" },
  { k: "mood", label: "Stimmung", unit: "/10" },
  { k: "productivity", label: "Produktivität", unit: "/10" },
  { k: "sleepQuality", label: "Schlafqualität", unit: "/10" },
  { k: "sleepNotes", label: "Schlaf-Notizen" },
  { k: "activities", label: "Aktivitäten" },
  { k: "nutrition", label: "Ernährung" },
  { k: "learning", label: "Gelernt" },
  { k: "thoughts", label: "Gedanken" },
  { k: "symptoms", label: "Symptome" },
  { k: "symptomsNotes", label: "Symptom-Notizen" },
  { k: "water", label: "Wasser", unit: " l" },
  { k: "steps", label: "Schritte" },
  { k: "weight", label: "Gewicht", unit: " kg" },
  { k: "bodyFat", label: "Körperfett", unit: " %" },
  { k: "restingHr", label: "Ruhepuls", unit: " bpm" },
];

const fmtDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

export default function ImportPage() {
  const { mutate } = useSWRConfig();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [images, setImages] = useState<Img[]>([]);
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [reading, setReading] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<ImportDraft | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const addFiles = async (list: File[]) => {
    if (list.length === 0) return;
    const pdfs = list.filter(isPdf);
    const imgs = list.filter((f) => IMAGE_TYPES.includes(f.type));
    if (pdfs.length + imgs.length < list.length) toast.error("Nur PDFs und Bilder (PNG, JPG, WebP, GIF) werden unterstützt.");

    const pdf = pdfs[0];
    if (pdfs.length > 1) toast.error("Bitte nur ein PDF auf einmal.");
    if (pdf && pdf.size > MAX_PDF_MB * MB) toast.error(`Das PDF ist zu groß (max. ${MAX_PDF_MB} MB).`);
    else if (pdf) setFile(pdf);

    const room = MAX_IMAGES - images.length;
    if (imgs.length > room) toast.error(`Höchstens ${MAX_IMAGES} Bilder auf einmal.`);
    if (room <= 0 || imgs.length === 0) return;
    const shrunk = await Promise.all(imgs.slice(0, room).map(shrinkImage));
    setImages((cur) => [...cur, ...shrunk.map((f) => ({ id: crypto.randomUUID(), file: f, url: URL.createObjectURL(f) }))]);
  };

  const removeImage = (id: string) =>
    setImages((cur) => {
      const img = cur.find((i) => i.id === id);
      if (img) URL.revokeObjectURL(img.url);
      return cur.filter((i) => i.id !== id);
    });

  // Screenshots mit Strg+V irgendwo auf der Seite einfügen.
  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const files = Array.from(e.clipboardData?.files ?? []);
    if (files.length === 0 || analyzing) return;
    e.preventDefault();
    void addFiles(files);
  });
  useEffect(() => {
    const handler = (e: ClipboardEvent) => onPaste(e);
    window.addEventListener("paste", handler);
    return () => window.removeEventListener("paste", handler);
  }, []);

  const hasInput = Boolean(text.trim() || file || images.length);

  const analyze = async () => {
    if (!hasInput) return toast.error("Bitte Text eingeben, ein PDF oder Bilder hinzufügen.");
    const pdfAsText = file != null && file.size > MAX_UPLOAD_MB * MB;
    const uploadBytes = (file && !pdfAsText ? file.size : 0) + images.reduce((n, i) => n + i.file.size, 0);
    if (uploadBytes > MAX_UPLOAD_MB * MB) {
      return toast.error(`Die Anhänge sind zusammen zu groß (max. ${MAX_UPLOAD_MB} MB) – bitte in mehreren Durchgängen importieren.`);
    }
    setAnalyzing(true);
    setDraft(null);
    try {
      const form = new FormData();
      for (const img of images) form.append("images", img.file);
      if (file && pdfAsText) {
        setReading("PDF wird gelesen…");
        const extracted = await extractPdfText(file, (n, total) => setReading(`PDF wird gelesen… Seite ${n}/${total}`)).finally(() => setReading(null));
        if (!extracted.trim()) {
          throw new Error(`Im PDF ist kein Text auslesbar (vermutlich gescannt). Bitte auf unter ${MAX_UPLOAD_MB} MB verkleinern, dann liest die KI es direkt.`);
        }
        let combined = `${text.trim() ? `${text.trim()}\n\n` : ""}Inhalt aus dem PDF „${file.name}“:\n\n${extracted}`;
        if (combined.length > MAX_TEXT_CHARS) {
          combined = combined.slice(0, MAX_TEXT_CHARS);
          toast.warning(`Das PDF ist sehr lang – nur die ersten ${MAX_TEXT_CHARS.toLocaleString("de-DE")} Zeichen werden ausgewertet.`);
        }
        form.set("text", combined);
      } else {
        form.set("text", text);
        if (file) form.set("file", file);
      }
      const res = await fetch("/api/import/analyze", { method: "POST", body: form });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? `Fehler ${res.status}`);
      const d = data as ImportDraft;
      // Vorausgewählt ist alles, was es noch nicht gibt.
      const sel = new Set<string>();
      d.principles.forEach((p, i) => !p.duplicate && sel.add(key("principles", i)));
      d.quotes.forEach((q, i) => !q.duplicate && sel.add(key("quotes", i)));
      d.informations.forEach((x, i) => !x.duplicate && sel.add(key("informations", i)));
      d.days.forEach((_, i) => sel.add(key("days", i)));
      setSelected(sel);
      setDraft(d);
      const total = d.principles.length + d.quotes.length + d.informations.length + d.days.length;
      if (total === 0) toast.info("Die KI hat nichts Passendes zum Eintragen gefunden.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Analyse fehlgeschlagen");
    } finally {
      setAnalyzing(false);
    }
  };

  const toggle = (k: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const apply = async () => {
    if (!draft) return;
    // Die Markierungen duplicate/existing verwirft der Server beim Validieren.
    const pick = <T,>(s: Section, items: T[]) => items.filter((_, i) => selected.has(key(s, i)));
    setSaving(true);
    try {
      const res = await api.post<{ principles: number; quotes: number; informations: number; days: number }>("/api/import/apply", {
        principles: pick("principles", draft.principles),
        quotes: pick("quotes", draft.quotes),
        informations: pick("informations", draft.informations),
        days: pick("days", draft.days),
      });
      const parts = [
        res.principles && `${res.principles} Prinzipien`,
        res.quotes && `${res.quotes} Zitate`,
        res.days && `${res.days} Tage`,
        res.informations && `${res.informations} Informationen`,
      ].filter(Boolean);
      toast.success(`Eingetragen: ${parts.join(", ")}`);
      mutate(() => true);
      setDraft(null);
      setText("");
      setFile(null);
      images.forEach((i) => URL.revokeObjectURL(i.url));
      setImages([]);
    } finally {
      setSaving(false);
    }
  };

  const count = selected.size;

  return (
    <>
      <PageHeader title="KI-Import" description="Text eingeben, PDF oder Screenshots hinzufügen – die KI sortiert alles an die richtige Stelle." />
      <div className="grid max-w-3xl gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Eingabe</CardTitle>
              <CardDescription>Prinzipien, Zitate, Performance-Tracking (auch Schlaf) und sonstige Informationen</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4">
            {/* PDF und Bilder */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void addFiles(Array.from(e.dataTransfer.files));
              }}
              className={cn(
                "flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors",
                dragging ? "border-primary bg-accent" : "hover:bg-accent/50",
              )}
            >
              <FileUpIcon className="size-6 text-muted-foreground" />
              <p className="text-sm">
                PDF oder Bilder hierher ziehen,{" "}
                <button type="button" className="font-medium text-primary underline-offset-4 hover:underline" onClick={() => fileInput.current?.click()}>
                  auswählen
                </button>{" "}
                oder Screenshot mit <kbd className="rounded border bg-muted px-1 font-sans text-xs">Strg</kbd>+
                <kbd className="rounded border bg-muted px-1 font-sans text-xs">V</kbd> einfügen
              </p>
              <p className="text-xs text-muted-foreground">
                bis {MAX_UPLOAD_MB} MB inkl. Bilder und Tabellen, größere PDFs (max. {MAX_PDF_MB} MB) werden als Text gelesen
              </p>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept={["application/pdf", ".pdf", ...IMAGE_TYPES].join(",")}
                className="hidden"
                onChange={(e) => {
                  void addFiles(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
            </div>

            {(file || images.length > 0) && (
              <div className="grid gap-3">
                {file && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <FileTextIcon className="size-4 text-primary" />
                    <span className="font-medium">{file.name}</span>
                    <span className="text-muted-foreground tabular-nums">{(file.size / MB).toFixed(1)} MB</span>
                    {file.size > MAX_UPLOAD_MB * MB && <Badge variant="soft">wird als Text gelesen</Badge>}
                    <Button variant="ghost" size="icon-sm" onClick={() => setFile(null)} aria-label="PDF entfernen" disabled={analyzing}>
                      <XIcon />
                    </Button>
                  </div>
                )}
                {images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {images.map((img) => (
                      <div key={img.id} className="group relative size-24 overflow-hidden rounded-md border bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element -- lokale Blob-URL */}
                        <img src={img.url} alt={img.file.name} className="size-full object-cover" />
                        <Button
                          variant="secondary"
                          size="icon-sm"
                          onClick={() => removeImage(img.id)}
                          aria-label={`${img.file.name} entfernen`}
                          disabled={analyzing}
                          className="absolute top-1 right-1 size-6 opacity-90 shadow-sm"
                        >
                          <XIcon />
                        </Button>
                      </div>
                    ))}
                    <span className="flex items-center gap-1 self-end text-xs text-muted-foreground">
                      <ImageIcon className="size-3.5" />
                      {images.length === 1 ? "1 Bild" : `${images.length} Bilder`}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Text */}
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={analyzing}
              className="min-h-40 text-[14px] leading-relaxed"
              placeholder={
                "z. B.\n" +
                "Gestern 6 Stunden geschlafen, oft aufgewacht. Energie 5/10, Stimmung gut.\n" +
                "„Pain + Reflection = Progress“ – Ray Dalio\n" +
                "Prinzip: Erst die Realität akzeptieren, dann handeln.\n" +
                "Info: Haferflocken haben ca. 13 g Eiweiß pro 100 g."
              }
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={analyze} disabled={analyzing || !hasInput}>
                {analyzing ? <LoaderIcon className="animate-spin" /> : <SparklesIcon />}
                {analyzing ? (reading ? "PDF wird gelesen…" : "KI analysiert…") : "Bestätigen"}
              </Button>
              {analyzing && (
                <span className="text-xs text-muted-foreground tabular-nums">{reading ?? "Das kann bei PDFs und Bildern bis zu einer Minute dauern."}</span>
              )}
              {!analyzing && (
                <span className="text-xs text-muted-foreground">Es wird noch nichts gespeichert – du siehst zuerst eine Vorschau.</span>
              )}
            </div>
          </CardContent>
        </Card>

        {draft && (
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Vorschau</CardTitle>
                <CardDescription>Häkchen entfernen, was nicht eingetragen werden soll.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-6">
              {(draft.notes || draft.skipped > 0) && (
                <div className="flex gap-2 rounded-md bg-accent px-3 py-2 text-sm">
                  <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div className="grid gap-1">
                    {draft.notes && <p>{draft.notes}</p>}
                    {draft.skipped > 0 && (
                      <p className="text-muted-foreground">{draft.skipped} Einträge waren unvollständig oder ungültig und wurden ausgelassen.</p>
                    )}
                  </div>
                </div>
              )}

              <PreviewSection icon={CompassIcon} title="Prinzipien" href="/principles" n={draft.principles.length}>
                {draft.principles.map((p, i) => (
                  <Row key={i} checked={selected.has(key("principles", i))} onToggle={() => toggle(key("principles", i))} duplicate={p.duplicate}>
                    <p className="font-medium">{p.title}</p>
                    <p className="text-muted-foreground">{p.description}</p>
                    <Meta items={[p.category, p.source, ...p.tags.map((t) => `#${t}`)]} />
                  </Row>
                ))}
              </PreviewSection>

              <PreviewSection icon={QuoteIcon} title="Zitate" href="/quotes" n={draft.quotes.length}>
                {draft.quotes.map((q, i) => (
                  <Row key={i} checked={selected.has(key("quotes", i))} onToggle={() => toggle(key("quotes", i))} duplicate={q.duplicate}>
                    <p>„{q.text}“</p>
                    <Meta items={[q.author ?? "Unbekannt", q.source, ...q.tags.map((t) => `#${t}`)]} />
                  </Row>
                ))}
              </PreviewSection>

              <PreviewSection icon={MoonStarIcon} title="Performance-Tracking" href="/review" n={draft.days.length}>
                {draft.days.map((d, i) => (
                  <Row key={d.date} checked={selected.has(key("days", i))} onToggle={() => toggle(key("days", i))}>
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {fmtDate(d.date)}
                      {d.existing && <Badge variant="soft">ergänzt vorhandenen Tag</Badge>}
                    </p>
                    <dl className="grid gap-x-3 gap-y-0.5 sm:grid-cols-[auto_1fr]">
                      {DAY_FIELDS.map(({ k, label, unit }) => {
                        const v = d[k];
                        if (v == null || (Array.isArray(v) && v.length === 0)) return null;
                        return (
                          <div key={k} className="contents">
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd className="whitespace-pre-wrap">{Array.isArray(v) ? v.join(", ") : `${v}${unit ?? ""}`}</dd>
                          </div>
                        );
                      })}
                    </dl>
                  </Row>
                ))}
              </PreviewSection>

              <PreviewSection icon={LibraryIcon} title="Informationen" href="/information" n={draft.informations.length}>
                {draft.informations.map((x, i) => (
                  <Row key={i} checked={selected.has(key("informations", i))} onToggle={() => toggle(key("informations", i))} duplicate={x.duplicate}>
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {x.title} <Badge variant="soft">{x.topic}</Badge>
                    </p>
                    <p className="whitespace-pre-wrap text-muted-foreground">{x.content}</p>
                    <Meta items={[x.source, ...x.tags.map((t) => `#${t}`)]} />
                  </Row>
                ))}
              </PreviewSection>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <span className="text-xs text-muted-foreground">
                  Bewertungen und Kennzahlen ersetzen vorhandene Werte, Texte werden ergänzt. Modell: {draft.model}
                </span>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setDraft(null)} disabled={saving}>
                    Verwerfen
                  </Button>
                  <Button onClick={apply} disabled={saving || count === 0}>
                    {saving ? <LoaderIcon className="animate-spin" /> : <CheckCheckIcon />}
                    {count === 1 ? "1 Eintrag eintragen" : `${count} Einträge eintragen`}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

function PreviewSection({
  icon: Icon,
  title,
  href,
  n,
  children,
}: {
  icon: React.ElementType;
  title: string;
  href: string;
  n: number;
  children: React.ReactNode;
}) {
  if (n === 0) return null;
  return (
    <section className="grid gap-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-muted-foreground" /> {title}
        <span className="font-normal text-muted-foreground tabular-nums">{n}</span>
        <Link href={href} className="ml-auto text-xs font-normal text-muted-foreground underline-offset-4 hover:underline">
          öffnen
        </Link>
      </h3>
      <div className="grid gap-1.5">{children}</div>
    </section>
  );
}

function Row({ checked, onToggle, duplicate, children }: { checked: boolean; onToggle: () => void; duplicate?: boolean; children: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors hover:bg-accent/50", !checked && "opacity-55")}>
      <Checkbox checked={checked} onCheckedChange={onToggle} className="mt-0.5" />
      <div className="grid min-w-0 flex-1 gap-1">
        {duplicate && (
          <Badge variant="outline" className="w-fit">
            bereits vorhanden
          </Badge>
        )}
        {children}
      </div>
    </label>
  );
}

function Meta({ items }: { items: (string | null | undefined)[] }) {
  const list = items.filter(Boolean);
  if (list.length === 0) return null;
  return <p className="text-xs text-muted-foreground">{list.join(" · ")}</p>;
}
