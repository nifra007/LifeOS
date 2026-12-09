import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { auth } from "@/auth";
import { prisma } from "./prisma";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Liefert die ID des eingeloggten Nutzers oder wirft 401. */
export async function requireUser() {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) throw new HttpError(401, "Nicht angemeldet");
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, timezone: true, name: true } });
  if (!user) throw new HttpError(401, "Nutzer nicht gefunden");
  return user;
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Ungültiges JSON");
  }
  return schema.parse(raw);
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response | unknown>;

/** Einheitliches Fehler-Handling für Route Handlers. */
export function route<C = unknown>(fn: Handler<C>) {
  return async (req: Request, ctx: C) => {
    try {
      const result = await fn(req, ctx);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (err) {
      if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
      if (err instanceof ZodError)
        return NextResponse.json({ error: "Validierungsfehler", issues: err.issues }, { status: 422 });
      console.error(err);
      return NextResponse.json({ error: "Interner Fehler" }, { status: 500 });
    }
  };
}

export type IdCtx = { params: Promise<{ id: string }> };

export function searchParam(req: Request, key: string) {
  return new URL(req.url).searchParams.get(key);
}

/** Sicherstellen, dass ein Datensatz dem Nutzer gehört. */
export function assertFound<T>(v: T | null | undefined, what = "Eintrag"): T {
  if (!v) throw new HttpError(404, `${what} nicht gefunden`);
  return v;
}
