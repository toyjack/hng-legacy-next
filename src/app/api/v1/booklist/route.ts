import { getHngData } from "@/lib/hng/dataset";
import { v1Booklist } from "@/lib/legacy/api";

export async function GET() {
  return v1Booklist(await getHngData());
}
