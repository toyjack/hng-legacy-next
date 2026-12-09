import { getHngData } from "@/lib/hng/dataset";
import { searchView } from "@/lib/ai/markdown-views";

// Internal target of the proxy rewrite for /search/{q}.md (see src/proxy.ts).
export async function GET(request: Request, { params }: { params: Promise<{ q: string }> }) {
  return searchView(await getHngData(), request, (await params).q);
}
