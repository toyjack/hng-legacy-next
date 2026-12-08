import { getHngData } from "@/lib/hng/dataset";
import { legacyImageTarget } from "@/lib/hng/images";
import { legacySegments } from "@/lib/legacy/params";

/** Legacy image URLs (/image/{book}/{filename}) redirect to the R2 bucket. */
export async function GET(request: Request) {
  const [book = "", filename = "", ...rest] = legacySegments(request, "/image/");
  const target = rest.length === 0 ? legacyImageTarget(await getHngData(), book, filename) : null;
  if (!target) return new Response("Not Found", { status: 404 });
  return new Response(null, {
    status: 308,
    headers: { Location: target, "Cache-Control": "public, max-age=86400" },
  });
}
