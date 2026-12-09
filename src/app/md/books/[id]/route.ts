import { getHngData } from "@/lib/hng/dataset";
import { bookView } from "@/lib/ai/markdown-views";

// Internal target of the proxy rewrite for /books/{id}.md (see src/proxy.ts).
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bookView(await getHngData(), request, (await params).id);
}
