"use client";
import { useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import { useTheme } from "next-themes";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import Link from "next/link";
import { DownloadIcon, LogOutIcon, MonitorIcon, MoonIcon, SunIcon, WandSparklesIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";

interface Settings {
  name: string | null;
  email: string;
  timezone: string;
  createdAt: string;
}

export default function SettingsPage() {
  const { data, mutate } = useSWR<Settings>("/api/settings");
  const { theme, setTheme } = useTheme();
  // Theme ist erst im Browser bekannt → erst nach dem Mount markieren (keine Hydration-Abweichung)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return (
    <>
      <PageHeader title="Einstellungen" description="Profil, Darstellung und Daten." />
      <div className="grid max-w-2xl gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Profil</CardTitle>
              <CardDescription>{data?.email}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>{data ? <ProfileForm data={data} onSaved={() => mutate()} /> : <Skeleton className="h-32" />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Darstellung</CardTitle>
              <CardDescription>Light, Dark oder automatisch nach System</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-2">
            {[
              { v: "light", l: "Hell", i: SunIcon },
              { v: "dark", l: "Dunkel", i: MoonIcon },
              { v: "system", l: "System", i: MonitorIcon },
            ].map(({ v, l, i: I }) => (
              <button
                key={v}
                onClick={() => setTheme(v)}
                className={cn("flex flex-col items-center gap-2 rounded-lg border p-4 text-sm transition-colors hover:bg-accent", mounted && theme === v && "border-primary bg-accent")}
              >
                <I className="size-5" /> {l}
              </button>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Daten</CardTitle>
              <CardDescription>Deine Daten gehören dir – KI-Import aus PDF oder Text und vollständiger JSON-Export.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/import">
                <WandSparklesIcon /> Daten importieren (KI)
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <a href="/api/export">
                <DownloadIcon /> Export herunterladen
              </a>
            </Button>
            <Button variant="ghost" onClick={() => signOut({ callbackUrl: "/login" })}>
              <LogOutIcon /> Abmelden
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Tastaturkürzel</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-1.5 text-sm">
            {[
              ["⌘K / Strg+K oder /", "Globale Suche"],
              ["G dann D", "Dashboard"],
              ["G dann T", "Heute"],
              ["G dann K", "Kalender"],
              ["G dann R", "Abend-Review"],
              ["G dann Z", "Ziele"],
              ["G dann A", "Analytics"],
            ].map(([k, l]) => (
              <div key={k} className="flex justify-between">
                <span className="text-muted-foreground">{l}</span>
                <kbd className="rounded border bg-muted px-1.5 font-mono text-xs">{k}</kbd>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function ProfileForm({ data, onSaved }: { data: Settings; onSaved: () => void }) {
  const [name, setName] = useState(data.name ?? "");
  const [timezone, setTimezone] = useState(data.timezone);
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [data.timezone];
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        await api.patch("/api/settings", { name, timezone });
        toast.success("Gespeichert");
        onSaved();
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="s-name">Name</Label>
        <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="s-tz">Zeitzone</Label>
        <Input id="s-tz" list="tz-list" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
        <datalist id="tz-list">
          {zones.map((z) => (
            <option key={z} value={z} />
          ))}
        </datalist>
        <p className="text-xs text-muted-foreground">
          Tage werden in deiner lokalen Zeitzone berechnet (Browser: {Intl.DateTimeFormat().resolvedOptions().timeZone}).
        </p>
      </div>
      <div>
        <Button type="submit">Speichern</Button>
      </div>
    </form>
  );
}
