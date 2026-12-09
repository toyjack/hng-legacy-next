import { getHngData } from "@/lib/hng/dataset";
import { booksView } from "@/lib/ai/markdown-views";

// Internal target of the proxy rewrite for /books.md (see src/proxy.ts).
export async function GET(request: Request) {
  return booksView(await getHngData(), request);
}
