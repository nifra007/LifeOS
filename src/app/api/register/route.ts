import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { HttpError, parseBody, route } from "@/lib/api";
import { registerSchema } from "@/lib/validators";
import { STARTER_PRINCIPLES, STARTER_QUOTES } from "@/lib/seed-data";

export const POST = route(async (req) => {
  // Nach dem Anlegen des eigenen Kontos ALLOW_REGISTRATION=false setzen, damit sich niemand sonst registriert.
  if (process.env.ALLOW_REGISTRATION === "false") throw new HttpError(403, "Registrierung ist deaktiviert");
  const data = await parseBody(req, registerSchema);
  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) throw new HttpError(409, "Diese E-Mail ist bereits registriert");
  const user = await prisma.user.create({
    data: {
      email: data.email,
      name: data.name,
      timezone: data.timezone || "Europe/Berlin",
      passwordHash: await bcrypt.hash(data.password, 12),
      principles: { create: STARTER_PRINCIPLES },
      quotes: { create: STARTER_QUOTES },
      habits: {
        create: [
          { name: "Lesen", category: "READING", icon: "📚", color: "#3b82f6", sortOrder: 0 },
          { name: "Lernen", category: "LEARNING", icon: "🧠", color: "#8b5cf6", sortOrder: 1 },
          { name: "Sport", category: "SPORT", icon: "🏋️", color: "#f97316", sortOrder: 2 },
          { name: "Gesunde Ernährung", category: "NUTRITION", icon: "🥗", color: "#22c55e", sortOrder: 3 },
        ],
      },
    },
  });
  return { id: user.id };
});
