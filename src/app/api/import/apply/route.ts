import { parseBody, requireUser, route } from "@/lib/api";
import { importApply } from "@/lib/validators";
import { applyImport } from "@/lib/services/import";

// POST → die in der Vorschau ausgewählten Einträge speichern
export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await parseBody(req, importApply);
  return applyImport(user.id, data);
});
