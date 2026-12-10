"use client";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import {
  ActivityIcon,
  BatteryChargingIcon,
  BedIcon,
  BrainIcon,
  DropletsIcon,
  FootprintsIcon,
  HeartPulseIcon,
  LightbulbIcon,
  PercentIcon,
  ScaleIcon,
  SmileIcon,
  TrendingUpIcon,
  UtensilsIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { DateNav } from "@/components/date-nav";
import { ScoreSlider } from "@/components/score-slider";
import { SaveIndicator } from "@/components/save-indicator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAutosave, type SaveState } from "@/hooks/use-autosave";
import { useToday } from "@/hooks/use-today";
import { api } from "@/lib/client";
import { isDayKey } from "@/lib/dates";
import { BOWEL_OPTIONS, SYMPTOMS } from "@/lib/constants";
import { Chip } from "@/components/chip";
import type { Metric, Review } from "@/lib/types";

type ReviewFields = Omit<Review, "id" | "userId" | "date" | "createdAt" | "updatedAt">;
type MetricFields = Pick<Metric, "water" | "steps" | "weight" | "bodyFat" | "restingHr">;

const EMPTY: ReviewFields = {
  activities: null,
  nutrition: null,
  learning: null,
  thoughts: null,
  energy: null,
  mood: null,
  productivity: null,
  sleepQuality: null,
  sleepNotes: null,
  bowel: null,
  bowelNotes: null,
  symptoms: [],
  symptomsNotes: null,
};

export default function ReviewPage() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const today = useToday();
  const q = params.get("date");
  const date = isDayKey(q) ? q : today;
  const { data } = useSWR<{ review: Review | null; metric: Metric | null }>(`/api/reviews?date=${date}`, {
    revalidateOnFocus: false,
  });

  return (
    <>
      <PageHeader
        title="Evening Performance Review"
        description="Reflektiere deinen Tag – Pain + Reflection = Progress."
        actions={<DateNav date={date} onChange={(d) => router.replace(d === today ? pathname : `${pathname}?date=${d}`, { scroll: false })} />}
      />
      {data ? (
        <ReviewForm key={date} date={date} review={data.review} metric={data.metric} />
      ) : (
        <div className="grid gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-72" />
        </div>
      )}
    </>
  );
}

function ReviewForm({ date, review, metric }: { date: string; review: Review | null; metric: Metric | null }) {
  const { mutate } = useSWRConfig();
  const [v, setV] = useState<ReviewFields>(() => (review ? { ...EMPTY, ...pickFields(review) } : EMPTY));
  const [m, setM] = useState<MetricFields>(() => ({
    water: metric?.water ?? null,
    steps: metric?.steps ?? null,
    weight: metric?.weight ?? null,
    bodyFat: metric?.bodyFat ?? null,
    restingHr: metric?.restingHr ?? null,
  }));

  const afterSave = () =>
    mutate((k) => typeof k === "string" && (k.startsWith("/api/dashboard") || k.startsWith("/api/analytics")));

  const reviewSave = useAutosave<ReviewFields>(async (patch) => {
    await api.put("/api/reviews", { date, ...patch });
    mutate(`/api/reviews?date=${date}`);
    afterSave();
  }, date);
  const metricSave = useAutosave<MetricFields>(async (patch) => {
    await api.put("/api/metrics", { date, ...patch });
    afterSave();
  }, date);

  const set = <K extends keyof ReviewFields>(k: K, value: ReviewFields[K]) => {
    setV((cur) => ({ ...cur, [k]: value }));
    reviewSave.queue({ [k]: value } as Partial<ReviewFields>);
  };
  const setMetric = <K extends keyof MetricFields>(k: K, raw: string, int = false) => {
    const value = raw === "" ? null : int ? parseInt(raw, 10) : parseFloat(raw.replace(",", "."));
    const clean = value == null || Number.isNaN(value) ? null : value;
    setM((cur) => ({ ...cur, [k]: clean }));
    metricSave.queue({ [k]: clean } as Partial<MetricFields>);
  };

  const combined: SaveState = [reviewSave.state, metricSave.state].includes("error")
    ? "error"
    : [reviewSave.state, metricSave.state].includes("saving")
      ? "saving"
      : [reviewSave.state, metricSave.state].includes("pending")
        ? "pending"
        : [reviewSave.state, metricSave.state].includes("saved")
          ? "saved"
          : "idle";

  const toggleSymptom = (s: string) => set("symptoms", v.symptoms.includes(s) ? v.symptoms.filter((x) => x !== s) : [...v.symptoms, s]);

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="flex justify-end lg:col-span-5">
        <SaveIndicator state={combined} />
      </div>

      {/* Bewertungen */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <div>
            <CardTitle>Wie war dein Tag?</CardTitle>
            <CardDescription>Skala 1–10 · wird für Analytics und Jahresrückblick verwendet</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <ScoreSlider label="Energie-Level" icon={BatteryChargingIcon} value={v.energy} onChange={(x) => set("energy", x)} low="erschöpft" high="voller Energie" />
          <ScoreSlider label="Stimmung" icon={SmileIcon} value={v.mood} onChange={(x) => set("mood", x)} low="schlecht" high="großartig" />
          <ScoreSlider label="Produktivität" icon={TrendingUpIcon} value={v.productivity} onChange={(x) => set("productivity", x)} low="unproduktiv" high="im Flow" />
          <ScoreSlider label="Schlafqualität" icon={BedIcon} value={v.sleepQuality} onChange={(x) => set("sleepQuality", x)} low="kaum geschlafen" high="erholt" />
        </CardContent>
      </Card>

      {/* Freitexte */}
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>Reflexion</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <TextField icon={ActivityIcon} label="Was habe ich heute gemacht?" value={v.activities} onChange={(x) => set("activities", x)} placeholder="Training, Arbeit, Treffen …" />
          <TextField icon={UtensilsIcon} label="Was habe ich gegessen?" value={v.nutrition} onChange={(x) => set("nutrition", x)} placeholder="Frühstück, Mittag, Abendessen, Snacks …" />
          <TextField icon={BrainIcon} label="Was habe ich gelernt?" value={v.learning} onChange={(x) => set("learning", x)} placeholder="Neue Erkenntnisse, Fähigkeiten, Fakten …" />
          <TextField icon={LightbulbIcon} label="Wichtige Erkenntnisse oder Gedanken" value={v.thoughts} onChange={(x) => set("thoughts", x)} placeholder="Was würde ich morgen anders machen? Welches Prinzip hat geholfen?" />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4 lg:col-span-2">
        {/* Schlaf */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Schlaf</CardTitle>
              <CardDescription>Dauer, Einschlafen, Aufwachen, Träume</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Textarea
              value={v.sleepNotes ?? ""}
              onChange={(e) => set("sleepNotes", e.target.value || null)}
              placeholder="z. B. 23:30–6:45, einmal aufgewacht, Handy vor dem Schlafen"
              className="min-h-16"
            />
          </CardContent>
        </Card>

        {/* Stuhlgang */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Stuhlgang</CardTitle>
              <CardDescription>Verdauung im Blick behalten</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(BOWEL_OPTIONS) as (keyof typeof BOWEL_OPTIONS)[]).map((k) => (
                <Chip key={k} active={v.bowel === k} onClick={() => set("bowel", v.bowel === k ? null : k)}>
                  {BOWEL_OPTIONS[k]}
                </Chip>
              ))}
            </div>
            <Input value={v.bowelNotes ?? ""} onChange={(e) => set("bowelNotes", e.target.value || null)} placeholder="Notizen (optional)" />
          </CardContent>
        </Card>

        {/* Symptome */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Körperliche Symptome</CardTitle>
              <CardDescription>Mehrfachauswahl</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="flex flex-wrap gap-1.5">
              {SYMPTOMS.map((s) => (
                <Chip key={s} active={v.symptoms.includes(s)} onClick={() => toggleSymptom(s)}>
                  {s}
                </Chip>
              ))}
              {v.symptoms
                .filter((s) => !(SYMPTOMS as readonly string[]).includes(s))
                .map((s) => (
                  <Chip key={s} active onClick={() => toggleSymptom(s)}>
                    {s}
                  </Chip>
                ))}
            </div>
            <Textarea
              value={v.symptomsNotes ?? ""}
              onChange={(e) => set("symptomsNotes", e.target.value || null)}
              placeholder="Weitere Symptome / Details"
              className="min-h-16"
            />
          </CardContent>
        </Card>

        {/* Kennzahlen */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Tägliche Kennzahlen</CardTitle>
              <CardDescription>Wasser, Schritte, Körperwerte</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <NumField icon={DropletsIcon} label="Wasser" unit="l" step="0.1" value={m.water} onChange={(x) => setMetric("water", x)} />
            <NumField icon={FootprintsIcon} label="Schritte" step="1" value={m.steps} onChange={(x) => setMetric("steps", x, true)} />
            <NumField icon={ScaleIcon} label="Gewicht" unit="kg" step="0.1" value={m.weight} onChange={(x) => setMetric("weight", x)} />
            <NumField icon={PercentIcon} label="Körperfett" unit="%" step="0.1" value={m.bodyFat} onChange={(x) => setMetric("bodyFat", x)} />
            <NumField icon={HeartPulseIcon} label="Ruhepuls" unit="bpm" step="1" value={m.restingHr} onChange={(x) => setMetric("restingHr", x, true)} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function pickFields(r: Review): ReviewFields {
  return {
    activities: r.activities,
    nutrition: r.nutrition,
    learning: r.learning,
    thoughts: r.thoughts,
    energy: r.energy,
    mood: r.mood,
    productivity: r.productivity,
    sleepQuality: r.sleepQuality,
    sleepNotes: r.sleepNotes,
    bowel: r.bowel,
    bowelNotes: r.bowelNotes,
    symptoms: r.symptoms,
    symptomsNotes: r.symptomsNotes,
  };
}

function TextField({
  icon: Icon,
  label,
  value,
  onChange,
  placeholder,
}: {
  icon: React.ElementType;
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="flex items-center gap-2 text-sm font-medium">
        <Icon className="size-4 text-muted-foreground" /> {label}
      </span>
      <Textarea value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} placeholder={placeholder} className="min-h-24 text-[14px] leading-relaxed" />
    </label>
  );
}

function NumField({
  icon: Icon,
  label,
  unit,
  value,
  onChange,
  step,
}: {
  icon: React.ElementType;
  label: string;
  unit?: string;
  value: number | null;
  onChange: (raw: string) => void;
  step: string;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </span>
      <div className="relative">
        <Input type="number" inputMode="decimal" step={step} min={0} defaultValue={value ?? ""} onChange={(e) => onChange(e.target.value)} className="pr-10 tabular-nums" />
        {unit && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span>}
      </div>
    </label>
  );
}
