import { connection } from "next/server";
import { getHngData } from "@/lib/hng/dataset";
import { v1Booklist } from "@/lib/legacy/api";

export async function GET() {
  // Render per request: a prerendered (static) response would get Vercel's CDN
  // default `Access-Control-Allow-Origin: *`, which the frozen v1 must not have.
  await connection();
  return v1Booklist(await getHngData());
}
