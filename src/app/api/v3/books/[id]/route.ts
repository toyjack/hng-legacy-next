import { getHngData } from "@/lib/hng/dataset";
import { book } from "@/lib/v3/api";
import { v3Options } from "@/lib/v3/http";

export async function GET(request: Request) {
  return book(await getHngData(), request);
}

export const OPTIONS = v3Options;
