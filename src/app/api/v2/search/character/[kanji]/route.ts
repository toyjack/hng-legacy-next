import { getHngData } from "@/lib/hng/dataset";
import { v2Search } from "@/lib/legacy/api";
import { legacySegments } from "@/lib/legacy/params";

export async function GET(request: Request) {
  const [kanji = ""] = legacySegments(request, "/api/v2/search/character/");
  return v2Search(await getHngData(), kanji);
}
