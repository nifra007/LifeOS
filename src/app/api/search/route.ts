import { requireUser, route, searchParam } from "@/lib/api";
import { globalSearch } from "@/lib/services/search";

export const GET = route(async (req) => {
  const user = await requireUser();
  const q = (searchParam(req, "q") ?? "").trim();
  if (q.length < 2) return [];
  return globalSearch(user.id, q.slice(0, 100));
});
