import { getHngData } from "@/lib/hng/dataset";
import { llmsFullTxt } from "@/lib/ai/llms";

// Prerendered at build time: the text only depends on the generated dataset.
export async function GET() {
  return new Response(llmsFullTxt(await getHngData()), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Access-Control-Allow-Origin": "*" },
  });
}
