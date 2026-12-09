import { getHngData } from "@/lib/hng/dataset";
import { createHngMcpHandler, mcpOptions, serveMcp } from "@/lib/mcp/http";

const handler = createHngMcpHandler(getHngData);

const serve = (request: Request) => serveMcp(handler, request);

export const GET = serve;
export const POST = serve;
export const DELETE = serve;
export const OPTIONS = mcpOptions;
