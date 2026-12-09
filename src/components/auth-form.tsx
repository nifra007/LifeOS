"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { LoaderIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    try {
      if (mode === "register") {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.get("name"),
            email,
            password,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.issues?.[0]?.message ?? data.error ?? "Registrierung fehlgeschlagen");
      }
      const res = await signIn("credentials", { email, password, redirect: false });
      if (!res || res.error) throw new Error("E-Mail oder Passwort ist falsch");
      router.replace(params.get("callbackUrl") ?? "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 grid size-11 place-items-center rounded-xl bg-gradient-to-br from-primary to-violet-500 text-lg font-bold text-white shadow-lg shadow-primary/20">
          L
        </div>
        <h1 className="text-xl font-semibold tracking-tight">{mode === "login" ? "Willkommen zurück" : "Konto erstellen"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "login" ? "Melde dich bei Life OS an." : "Dein persönliches Betriebssystem fürs Leben."}
        </p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-sm">
        {mode === "register" && (
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required autoComplete="name" />
          </div>
        )}
        <div className="grid gap-2">
          <Label htmlFor="email">E-Mail</Label>
          <Input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Passwort</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={mode === "register" ? 8 : 1}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </div>
        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={loading} className="mt-1">
          {loading && <LoaderIcon className="animate-spin" />}
          {mode === "login" ? "Anmelden" : "Registrieren"}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            Noch kein Konto?{" "}
            <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/register">
              Registrieren
            </Link>
          </>
        ) : (
          <>
            Bereits registriert?{" "}
            <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/login">
              Anmelden
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
