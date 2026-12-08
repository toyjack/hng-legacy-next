import { getHngData } from "@/lib/hng/dataset";
import { v1Book } from "@/lib/legacy/api";
import { legacySegments } from "@/lib/legacy/params";

export async function GET(request: Request) {
  const [kanji = "", book = ""] = legacySegments(request, "/api/v1/search/character/");
  return v1Book(await getHngData(), kanji, book);
}
