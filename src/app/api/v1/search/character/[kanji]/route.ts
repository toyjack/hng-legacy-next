import { getHngData } from "@/lib/hng/dataset";
import { v1Search } from "@/lib/legacy/api";
import { legacySegments } from "@/lib/legacy/params";

export async function GET(request: Request) {
  const [kanji = ""] = legacySegments(request, "/api/v1/search/character/");
  return v1Search(await getHngData(), kanji);
}
