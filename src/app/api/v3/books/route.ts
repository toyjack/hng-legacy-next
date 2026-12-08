import { getHngData } from "@/lib/hng/dataset";
import { books } from "@/lib/v3/api";
import { v3Options } from "@/lib/v3/http";

export async function GET(request: Request) {
  return books(await getHngData(), request);
}

export const OPTIONS = v3Options;
