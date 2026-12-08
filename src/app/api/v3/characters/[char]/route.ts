import { getHngData } from "@/lib/hng/dataset";
import { getCharacter } from "@/lib/v3/api";
import { v3Options } from "@/lib/v3/http";

export async function GET(request: Request) {
  return getCharacter(await getHngData(), request);
}

export const OPTIONS = v3Options;
